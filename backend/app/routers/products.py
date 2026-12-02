import json
import os
import uuid
import shutil
from pathlib import Path
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status, File, UploadFile
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.product import Product, Review
from app.models.user import User
from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse,
    ReviewCreate,
    ReviewResponse,
)
from app.services.auth import get_current_admin, get_optional_user

router = APIRouter(prefix="/api/products", tags=["Products & Catalog"])

# Target directory for public product assets
PUBLIC_PRODUCTS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "frontend" / "public" / "products"
PUBLIC_PRODUCTS_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    product_id: Optional[str] = Query(None, description="Optional product slug/ID to name the stored file cleanly"),
    current_admin: Optional[User] = Depends(get_optional_user),
):
    """Upload product image with validation and save to static products folder"""
    """Upload product image with validation and save to frontend/public/products/"""
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "jpg"
    if ext not in ["jpg", "jpeg", "png", "webp"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Allowed formats: PNG, JPG, JPEG, WEBP"
        )
    
    unique_filename = f"prod-{uuid.uuid4().hex[:10]}.{ext}"
    safe_prefix = f"{product_id[:40]}-{uuid.uuid4().hex[:6]}" if product_id else f"prod-{uuid.uuid4().hex[:10]}"
    unique_filename = f"{safe_prefix}.{ext}"
    dest_path = PUBLIC_PRODUCTS_DIR / unique_filename

    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {
        "url": f"/products/{unique_filename}",
        "filename": unique_filename,
        "storage_folder": str(PUBLIC_PRODUCTS_DIR),
        "message": "Image uploaded successfully"
    }

@router.get("/media-library")
def list_stored_product_images():
    """List all product photos currently stored in frontend/public/products/"""
    allowed_exts = {".jpg", ".jpeg", ".png", ".webp"}
    files = []
    if PUBLIC_PRODUCTS_DIR.exists():
        for p in sorted(PUBLIC_PRODUCTS_DIR.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
            if p.is_file() and p.suffix.lower() in allowed_exts and not p.name.startswith("placeholder-"):
                size_kb = round(p.stat().st_size / 1024, 1)
                files.append({
                    "filename": p.name,
                    "url": f"/products/{p.name}",
                    "size_kb": size_kb,
                })
    return {
        "storage_folder": str(PUBLIC_PRODUCTS_DIR),
        "public_url_prefix": "/products/",
        "total": len(files),
        "files": files,
    }

def _format_product(p: Product) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "sub_title": p.sub_title,
        "category": p.category,
        "price": p.price,
        "original_price": p.original_price,
        "rating": p.rating,
        "review_count": p.review_count,
        "volume": p.volume,
        "tag": p.tag,
        "image": p.image,
        "gallery": json.loads(p.gallery or "[]"),
        "description": p.description,
        "short_description": p.short_description,
        "key_benefits": json.loads(p.key_benefits or "[]"),
        "ingredients_list": json.loads(p.ingredients_list or "[]"),
        "active_compounds": json.loads(p.active_compounds or "[]"),
        "usage_directions": p.usage_directions,
        "skin_type": json.loads(p.skin_type or '["All Skin Types"]'),
        "texture": p.texture,
        "in_stock": p.in_stock,
        "stock_count": p.stock_count,
        "created_at": p.created_at,
    }

@router.get("", response_model=List[ProductResponse])
def get_products(
    category: Optional[str] = Query(None, description="Filter by category (e.g. Skincare, Serums)"),
    search: Optional[str] = Query(None, description="Search term in title, ingredient, description"),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    sort_by: Optional[str] = Query("featured", description="featured | price-asc | price-desc | rating"),
    in_stock_only: bool = Query(False),
    db: Session = Depends(get_db)
):
    query = db.query(Product)

    if category and category.lower() != "all":
        query = query.filter(Product.category.ilike(category))

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Product.name.ilike(search_term)) |
            (Product.sub_title.ilike(search_term)) |
            (Product.description.ilike(search_term)) |
            (Product.ingredients_list.ilike(search_term))
        )

    if min_price is not None:
        query = query.filter(Product.price >= min_price)

    if max_price is not None:
        query = query.filter(Product.price <= max_price)

    if in_stock_only:
        query = query.filter(Product.in_stock == True)

    products = query.all()

    # In-memory custom sorting
    if sort_by == "price-asc":
        products.sort(key=lambda x: x.price)
    elif sort_by == "price-desc":
        products.sort(key=lambda x: x.price, reverse=True)
    elif sort_by == "rating":
        products.sort(key=lambda x: x.rating, reverse=True)
    else:  # featured
        products.sort(key=lambda x: 1 if x.tag == "Best Seller" else 0, reverse=True)

    return [_format_product(p) for p in products]

@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return _format_product(product)

@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    product_in: ProductCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    prod_id = product_in.id or f"prod-{product_in.name.lower().replace(' ', '-')[:25]}"
    existing = db.query(Product).filter(Product.id == prod_id).first()
    if existing:
        prod_id = f"{prod_id}-{int(db.query(Product).count()) + 1}"

    new_prod = Product(
        id=prod_id,
        name=product_in.name,
        sub_title=product_in.sub_title,
        category=product_in.category,
        price=product_in.price,
        original_price=product_in.original_price,
        rating=product_in.rating,
        review_count=product_in.review_count,
        volume=product_in.volume,
        tag=product_in.tag,
        image=product_in.image,
        gallery=json.dumps(product_in.gallery or [product_in.image]),
        description=product_in.description,
        short_description=product_in.short_description,
        key_benefits=json.dumps(product_in.key_benefits or []),
        ingredients_list=json.dumps(product_in.ingredients_list or []),
        active_compounds=json.dumps(product_in.active_compounds or []),
        usage_directions=product_in.usage_directions,
        skin_type=json.dumps(product_in.skin_type or ["All Skin Types"]),
        texture=product_in.texture,
        in_stock=product_in.in_stock,
        stock_count=product_in.stock_count,
    )
    db.add(new_prod)
    db.commit()
    db.refresh(new_prod)
    return _format_product(new_prod)

@router.post("/bulk-import")
def bulk_import_products(
    items: List[ProductCreate],
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Bulk import products from Excel/CSV payload, skipping duplicates by name."""
    existing_names = {
        row[0].strip().lower()
        for row in db.query(Product.name).all()
        if row[0]
    }
    imported_count = 0
    for idx, p in enumerate(items):
        if p.name.strip().lower() in existing_names:
            continue
        existing_names.add(p.name.strip().lower())
        slug_base = "".join(c if c.isalnum() or c == "-" else "-" for c in p.name.lower()).strip("-")[:45]
        prod_id = p.id or f"excel-{slug_base}-{uuid.uuid4().hex[:5]}"
        prod = Product(
            id=prod_id,
            name=p.name,
            sub_title=p.sub_title,
            category=p.category,
            price=p.price,
            original_price=p.original_price,
            rating=p.rating,
            review_count=p.review_count,
            volume=p.volume,
            tag=p.tag,
            image=p.image,
            gallery=json.dumps(p.gallery or [p.image]),
            description=p.description,
            short_description=p.short_description,
            key_benefits=json.dumps(p.key_benefits or []),
            ingredients_list=json.dumps(p.ingredients_list or []),
            active_compounds=json.dumps(p.active_compounds or []),
            usage_directions=p.usage_directions,
            skin_type=json.dumps(p.skin_type or ["All Skin Types"]),
            texture=p.texture,
            in_stock=p.in_stock,
            stock_count=p.stock_count,
        )
        db.add(prod)
        imported_count += 1
    db.commit()
    return {"imported": imported_count, "message": f"Imported {imported_count} products"}

@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: str,
    updates: ProductUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = updates.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if key in ["gallery", "key_benefits", "ingredients_list", "active_compounds", "skin_type"]:
            setattr(product, key, json.dumps(value))
        else:
            setattr(product, key, value)

    db.commit()
    db.refresh(product)
    return _format_product(product)

@router.patch("/{product_id}/stock", response_model=ProductResponse)
def toggle_product_stock(
    product_id: str,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product.in_stock = not product.in_stock
    db.commit()
    db.refresh(product)
    return _format_product(product)

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: str,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    db.delete(product)
    db.commit()
    return None

@router.post("/{product_id}/reviews", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def add_review(
    product_id: str,
    review_in: ReviewCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    user_name = review_in.user_name or (current_user.display_name if current_user else "Verified Shopper")
    user_email = current_user.email if current_user else None

    review = Review(
        product_id=product_id,
        user_name=user_name,
        user_email=user_email,
        rating=review_in.rating,
        comment=review_in.comment,
    )
    db.add(review)

    # Recalculate average rating
    all_reviews = db.query(Review).filter(Review.product_id == product_id).all()
    count = len(all_reviews) + 1
    total_rating = sum(r.rating for r in all_reviews) + review_in.rating
    product.rating = round(total_rating / count, 2)
    product.review_count = count

    db.commit()
    db.refresh(review)
    return review

@router.get("/{product_id}/reviews", response_model=List[ReviewResponse])
def get_product_reviews(product_id: str, db: Session = Depends(get_db)):
    return db.query(Review).filter(Review.product_id == product_id).order_by(Review.created_at.desc()).all()
