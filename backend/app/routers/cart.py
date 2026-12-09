from datetime import datetime, timezone
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.services.auth import get_current_user

router = APIRouter(prefix="/api/cart", tags=["Shopping Cart"])


class CartItemPayload(BaseModel):
    product_id: str = Field(..., min_length=1, max_length=120)
    quantity: int = Field(..., ge=1, le=50)
    selected_volume: Optional[str] = Field(None, max_length=60)


class CartSyncRequest(BaseModel):
    items: List[CartItemPayload] = Field(default_factory=list, max_length=50)


def _format_product(p: Product) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "subTitle": p.sub_title,
        "category": p.category,
        "price": p.price,
        "originalPrice": p.original_price,
        "rating": p.rating,
        "reviewCount": p.review_count,
        "volume": p.volume,
        "tag": p.tag,
        "image": p.image,
        "gallery": json.loads(p.gallery) if p.gallery else [p.image],
        "description": p.description,
        "shortDescription": p.short_description,
        "keyBenefits": json.loads(p.key_benefits) if p.key_benefits else [],
        "ingredientsList": json.loads(p.ingredients_list) if p.ingredients_list else [],
        "activeCompounds": json.loads(p.active_compounds) if p.active_compounds else [],
        "usageDirections": p.usage_directions,
        "skinType": json.loads(p.skin_type) if p.skin_type else ["All Skin Types"],
        "texture": p.texture,
        "inStock": p.in_stock,
        "stockCount": p.stock_count,
        "variants": json.loads(getattr(p, "variants", "[]") or "[]"),
    }


def _resolve_variant_info(p: Product, selected_volume: Optional[str]):
    variants = json.loads(getattr(p, "variants", "[]") or "[]")
    if not variants:
        return round(float(p.price), 2), int(p.stock_count or 0), p.volume
    vol_clean = (selected_volume or "").strip().lower()
    matched = next((v for v in variants if str(v.get("label", "")).strip().lower() == vol_clean), None) if vol_clean else variants[0]
    if not matched:
        matched = variants[0]
    return round(float(matched["price"]), 2), int(matched.get("stock_count") or 0), str(matched.get("label", p.volume))


def _build_cart_response(db: Session, user_uid: str) -> dict:
    rows = (
        db.query(CartItem)
        .filter(CartItem.user_id == user_uid)
        .order_by(CartItem.id.asc())
        .all()
    )
    formatted = []
    for row in rows:
        prod = db.query(Product).filter(Product.id == row.product_id).first()
        if not prod or not prod.in_stock:
            db.delete(row)
            continue
        v_price, v_stock, v_label = _resolve_variant_info(prod, row.selected_volume)
        if v_stock <= 0:
            db.delete(row)
            continue
        capped_qty = min(row.quantity, v_stock)
        if capped_qty != row.quantity:
            row.quantity = capped_qty
        p_dict = _format_product(prod)
        p_dict["price"] = v_price
        p_dict["volume"] = v_label
        p_dict["stockCount"] = v_stock
        formatted.append(
            {
                "product": p_dict,
                "quantity": capped_qty,
                "selectedVolume": v_label,
            }
        )
    db.commit()
    return {"items": formatted}


@router.get("")
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _build_cart_response(db, current_user.uid)


@router.put("")
def replace_cart(
    payload: CartSyncRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(CartItem).filter(CartItem.user_id == current_user.uid).delete()
    seen: dict[tuple[str, str], CartItem] = {}

    for item in payload.items:
        prod = db.query(Product).filter(Product.id == item.product_id).first()
        if not prod or not prod.in_stock:
            continue
        _, max_stock, v_label = _resolve_variant_info(prod, item.selected_volume)
        if max_stock <= 0:
            continue
        key = (item.product_id, v_label)
        if key in seen:
            seen[key].quantity = min(max_stock, seen[key].quantity + item.quantity)
        else:
            row = CartItem(
                user_id=current_user.uid,
                product_id=item.product_id,
                quantity=min(max_stock, item.quantity),
                selected_volume=v_label,
                updated_at=datetime.now(timezone.utc),
            )
            seen[key] = row
            db.add(row)

    db.commit()
    return _build_cart_response(db, current_user.uid)


@router.post("/merge")
def merge_guest_cart(
    payload: CartSyncRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Merge guest browser cart into authenticated account cart on login without losing items."""
    existing_rows = {
        (row.product_id, (row.selected_volume or "").strip()): row
        for row in db.query(CartItem).filter(CartItem.user_id == current_user.uid).all()
    }

    for item in payload.items:
        prod = db.query(Product).filter(Product.id == item.product_id).first()
        if not prod or not prod.in_stock:
            continue
        _, max_stock, v_label = _resolve_variant_info(prod, item.selected_volume)
        if max_stock <= 0:
            continue
        key = (item.product_id, v_label)
        if key in existing_rows:
            row = existing_rows[key]
            row.quantity = min(max_stock, row.quantity + item.quantity)
        else:
            row = CartItem(
                user_id=current_user.uid,
                product_id=item.product_id,
                quantity=min(max_stock, item.quantity),
                selected_volume=v_label,
            )
            existing_rows[key] = row
            db.add(row)

    db.commit()
    return _build_cart_response(db, current_user.uid)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(CartItem).filter(CartItem.user_id == current_user.uid).delete()
    db.commit()
    return None
