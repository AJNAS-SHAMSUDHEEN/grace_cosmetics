import json
import os
import re
import uuid
from pathlib import Path
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status, File, UploadFile
from fastapi.responses import Response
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
from app.services.audit import log_admin_action
from app.services.auth import get_current_admin, get_optional_user
from app.services.excel_importer import build_sample_excel_bytes, parse_excel_or_csv_upload

MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_EXCEL_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MB workbook with embedded photos


def _has_valid_image_signature(data: bytes, ext: str) -> bool:
    if len(data) < 12:
        return False
    if ext in ("jpg", "jpeg"):
        return data.startswith(b"\xff\xd8\xff")
    if ext == "png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == "webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False

router = APIRouter(prefix="/api/products", tags=["Products & Catalog"])

# Target directory for public product assets
PUBLIC_PRODUCTS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "frontend" / "public" / "products"
PUBLIC_PRODUCTS_DIR.mkdir(parents=True, exist_ok=True)

def _optimize_uploaded_image(data: bytes, ext: str) -> tuple[bytes, str]:
    """Compress & resize uploaded images to WebP when Pillow is available."""
    try:
        from io import BytesIO
        # pyrefly: ignore[missing-import]
        from PIL import Image

        with Image.open(BytesIO(data)) as img:
            img = img.convert("RGBA" if ext == "png" else "RGB")
            img.thumbnail((1200, 1200))
            out = BytesIO()
            img.save(out, format="WEBP", quality=84, method=6)
            return out.getvalue(), "webp"
    except ImportError:
        return data, ext
    except Exception:
        return data, ext


@router.post("/upload-image")
def upload_product_image(
    file: UploadFile = File(...),
    product_id: Optional[str] = Query(None, description="Optional product slug/ID to name the stored file cleanly"),
    current_admin: User = Depends(get_current_admin),
):
    """Upload product image (admin-only) with extension, size, magic-byte validation, and compression."""
    filename = file.filename or ""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ("jpg", "jpeg", "png", "webp"):
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Allowed formats: PNG, JPG, JPEG, WEBP",
        )

    content = file.file.read(MAX_IMAGE_UPLOAD_BYTES + 1)
    if len(content) > MAX_IMAGE_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image too large. Maximum allowed file size is 5 MB.",
        )
    if not _has_valid_image_signature(content, ext):
        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image file content.",
        )

    content, final_ext = _optimize_uploaded_image(content, ext)
    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "", product_id or "")[:40]
    safe_prefix = f"{safe_id}-{uuid.uuid4().hex[:6]}" if safe_id else f"prod-{uuid.uuid4().hex[:10]}"
    unique_filename = f"{safe_prefix}.{final_ext}"
    dest_path = (PUBLIC_PRODUCTS_DIR / unique_filename).resolve()
    if dest_path.parent != PUBLIC_PRODUCTS_DIR.resolve():
        raise HTTPException(status_code=400, detail="Invalid upload destination")

    with open(dest_path, "wb") as buffer:
        buffer.write(content)

    return {
        "url": f"/products/{unique_filename}",
        "filename": unique_filename,
        "storage_folder": str(PUBLIC_PRODUCTS_DIR),
        "message": "Image uploaded successfully",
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

@router.get("/excel-template")
def download_excel_template(current_admin: User = Depends(get_current_admin)):
    """Download a starter .xlsx template containing all 10 standard catalog columns."""
    content = build_sample_excel_bytes()
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="grace_catalog_template.xlsx"'},
    )


@router.post("/bulk-import-excel")
def bulk_import_excel_workbook(
    file: UploadFile = File(...),
    update_existing: bool = Query(True, description="Update existing products matched by name instead of skipping"),
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """One-click large-scale product importer supporting .xlsx (including embedded row images) and .csv."""
    filename = file.filename or "catalog.xlsx"
    lower = filename.lower()
    if not lower.endswith((".xlsx", ".csv")):
        raise HTTPException(
            status_code=400,
            detail="Unsupported spreadsheet format. Upload an .xlsx or .csv file.",
        )

    raw_bytes = file.file.read(MAX_EXCEL_UPLOAD_BYTES + 1)
    if len(raw_bytes) > MAX_EXCEL_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Excel file exceeds 50 MB size limit.")
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded Excel file is empty.")

    try:
        parsed_items, photos_extracted = parse_excel_or_csv_upload(
            raw_bytes,
            filename=filename,
            public_products_dir=PUBLIC_PRODUCTS_DIR,
            optimize_fn=_optimize_uploaded_image,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if not parsed_items:
        raise HTTPException(status_code=400, detail="No valid product rows found in the uploaded file.")

    existing_by_name = {
        p.name.strip().lower(): p
        for p in db.query(Product).all()
        if p.name
    }

    imported_count = 0
    updated_count = 0
    skipped_count = 0

    for item in parsed_items:
        key = item["name"].strip().lower()
        existing = existing_by_name.get(key)
        if existing:
            if not update_existing:
                skipped_count += 1
                continue
            existing.brand = item["brand"]
            existing.sub_title = item["sub_title"]
            existing.description = item["description"]
            existing.short_description = item["short_description"]
            existing.key_benefits = json.dumps(item["key_benefits"])
            existing.ingredients_list = json.dumps(item["ingredients_list"])
            existing.usage_directions = item["usage_directions"]
            existing.skin_type = json.dumps(item["skin_type"])
            existing.texture = item["texture"]
            existing.product_details = item["product_details"]
            existing.volume = item["volume"]
            if not existing.image or "placeholder-" in existing.image or "/products/excel-" in item["image"]:
                existing.image = item["image"]
                existing.gallery = json.dumps(item["gallery"])
            updated_count += 1
            continue

        slug_base = "".join(c if c.isalnum() or c == "-" else "-" for c in key).strip("-")[:45]
        prod_id = f"excel-{slug_base}-{uuid.uuid4().hex[:5]}"
        new_prod = Product(
            id=prod_id,
            brand=item["brand"],
            name=item["name"],
            sub_title=item["sub_title"],
            category=item["category"],
            price=item["price"],
            original_price=item["original_price"],
            rating=item["rating"],
            review_count=item["review_count"],
            volume=item["volume"],
            tag=item["tag"],
            image=item["image"],
            gallery=json.dumps(item["gallery"]),
            description=item["description"],
            short_description=item["short_description"],
            key_benefits=json.dumps(item["key_benefits"]),
            ingredients_list=json.dumps(item["ingredients_list"]),
            active_compounds=json.dumps(item["active_compounds"]),
            usage_directions=item["usage_directions"],
            skin_type=json.dumps(item["skin_type"]),
            texture=item["texture"],
            product_details=item["product_details"],
            in_stock=item["in_stock"],
            stock_count=item["stock_count"],
            variants=json.dumps(item["variants"]),
        )
        db.add(new_prod)
        existing_by_name[key] = new_prod
        imported_count += 1

    log_admin_action(
        db,
        current_admin,
        action="products_excel_import",
        target_type="product",
        target_id="bulk",
        details=f"file={filename} imported={imported_count} updated={updated_count} photos={photos_extracted}",
    )
    db.commit()
    return {
        "imported": imported_count,
        "updated": updated_count,
        "skipped": skipped_count,
        "photos_extracted": photos_extracted,
        "total_processed": len(parsed_items),
        "message": f"Imported {imported_count} new, updated {updated_count}, extracted {photos_extracted} embedded photos.",
    }


def _derive_brand(p: Product) -> str:
    explicit = (getattr(p, "brand", "") or "").strip()
    if explicit:
        return explicit
    tex = (p.texture or "").strip()
    if tex.lower().startswith("brand:"):
        return tex.split(":", 1)[1].strip()
    if "•" in (p.sub_title or ""):
        return p.sub_title.split("•", 1)[0].strip()
    return (p.name or "").split(" ", 1)[0].strip() or "Grace Beauty"


def _format_product(p: Product) -> dict:
    brand_val = _derive_brand(p)
    details_val = (getattr(p, "product_details", "") or "").strip()
    if not details_val:
        details_val = f"Brand: {brand_val}\nProduct: {p.name}\nCategory: {p.category}\nVolume / Size: {p.volume}"
    return {
        "id": p.id,
        "brand": brand_val,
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
        "product_details": details_val,
        "in_stock": p.in_stock,
        "stock_count": p.stock_count,
        "variants": json.loads(getattr(p, "variants", "[]") or "[]"),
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
        brand=product_in.brand or "",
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
        product_details=product_in.product_details or "",
        in_stock=product_in.in_stock,
        stock_count=product_in.stock_count,
        variants=json.dumps([v.model_dump() for v in (product_in.variants or [])]),
    )
    db.add(new_prod)
    log_admin_action(db, current_admin, "product_create", "product", prod_id, product_in.name)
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
            brand=p.brand or "",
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
            product_details=p.product_details or "",
            in_stock=p.in_stock,
            stock_count=p.stock_count,
            variants=json.dumps([v.model_dump() for v in (p.variants or [])]),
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
        if key in ["gallery", "key_benefits", "ingredients_list", "active_compounds", "skin_type", "variants"]:
            setattr(product, key, json.dumps(value))
        else:
            setattr(product, key, value)

    log_admin_action(db, current_admin, "product_update", "product", product_id, product.name)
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
    log_admin_action(db, current_admin, "product_toggle_stock", "product", product_id, f"in_stock={product.in_stock}")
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

    log_admin_action(db, current_admin, "product_delete", "product", product_id, product.name)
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
