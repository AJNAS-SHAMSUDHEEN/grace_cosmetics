from datetime import datetime, timezone
import json
from typing import Dict, List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy import case
from sqlalchemy.orm import Session
from app.models.coupon import Coupon
from app.models.order import Order
from app.models.product import Product

FREE_SHIPPING_THRESHOLD_USD = 150.0
STANDARD_SHIPPING_FEE_USD = 10.0

SUPPORTED_CURRENCIES: Dict[str, float] = {
    "USD": 1.0,
    "INR": 84.0,
    "QAR": 3.64,
    "AED": 3.67,
}


def resolve_currency_and_rate(raw_code: Optional[str]) -> Tuple[str, float]:
    code = (raw_code or "USD").strip().upper()
    if code == "UAE":
        code = "AED"
    if code not in SUPPORTED_CURRENCIES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported currency. Supported currencies: INR, QAR, AED (UAE), USD.",
        )
    return code, SUPPORTED_CURRENCIES[code]


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _parse_variants(prod: Product) -> List[dict]:
    raw = getattr(prod, "variants", "[]") or "[]"
    try:
        parsed = json.loads(raw) if isinstance(raw, str) else list(raw)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def restore_order_items_stock(db: Session, items: list) -> None:
    """Restore product and matching variant stock quantities cleanly."""
    for item in items:
        prod_id = item.get("product", {}).get("id") or item.get("product_id")
        qty = int(item.get("quantity") or 0)
        selected_vol = (item.get("selectedVolume") or item.get("selected_volume") or "").strip().lower()
        if not prod_id or qty <= 0:
            continue
        prod = db.query(Product).filter(Product.id == prod_id).first()
        if not prod:
            continue
        variants = _parse_variants(prod)
        if variants and selected_vol:
            for v in variants:
                if str(v.get("label", "")).strip().lower() == selected_vol:
                    v["stock_count"] = int(v.get("stock_count") or 0) + qty
                    break
            prod.variants = json.dumps(variants)
            prod.stock_count = sum(int(v.get("stock_count") or 0) for v in variants)
        else:
            prod.stock_count = int(prod.stock_count or 0) + qty

        if prod.stock_count > 0:
            prod.in_stock = True


def release_expired_unpaid_orders(db: Session) -> int:
    """Release reserved stock for online orders that stayed unpaid past their reservation deadline."""
    now = datetime.now(timezone.utc)
    candidates = (
        db.query(Order)
        .filter(
            Order.payment_method != "cod",
            Order.payment_status == "pending",
            Order.order_status.in_(["pending", "processing"]),
            Order.stock_reserved_until != None,
        )
        .all()
    )

    released_count = 0
    for ord_obj in candidates:
        if ord_obj.stock_reserved_until and now > _as_utc(ord_obj.stock_reserved_until):
            items = json.loads(ord_obj.items) if isinstance(ord_obj.items, str) else (ord_obj.items or [])
            restore_order_items_stock(db, items)
            ord_obj.payment_status = "expired"
            ord_obj.order_status = "cancelled"
            ord_obj.updated_at = now
            released_count += 1

    if released_count > 0:
        db.commit()
    return released_count


def calculate_and_reserve_order(
    db: Session,
    requested_items: list,
    coupon_code: Optional[str] = None,
) -> Tuple[list, float, float, float, float, Optional[Coupon]]:
    """
    Validate product & variant existence and stock, atomically decrement stock inside
    the active transaction, and recompute subtotal, coupon discount, shipping, and total on server.
    """
    if not requested_items:
        raise HTTPException(status_code=400, detail="Order must contain at least one item.")

    aggregated: Dict[Tuple[str, str], int] = {}
    for entry in requested_items:
        if isinstance(entry, dict):
            pid = entry.get("product_id") or (entry.get("product") or {}).get("id")
            qty = int(entry.get("quantity") or 0)
            vol = (entry.get("selectedVolume") or entry.get("selected_volume") or "").strip()
        else:
            pid = entry.resolved_product_id()
            qty = int(entry.quantity)
            vol = (entry.selectedVolume or "").strip()

        if not pid or qty < 1:
            raise HTTPException(status_code=400, detail="Invalid product or quantity in order items.")

        key = (pid, vol)
        aggregated[key] = aggregated.get(key, 0) + qty

    server_items = []
    subtotal = 0.0

    for (pid, selected_volume), qty in aggregated.items():
        prod = db.query(Product).filter(Product.id == pid).first()
        if not prod:
            raise HTTPException(status_code=404, detail=f"Product '{pid}' not found.")

        variants = _parse_variants(prod)
        matched_variant: Optional[dict] = None
        if variants:
            if selected_volume:
                matched_variant = next(
                    (v for v in variants if str(v.get("label", "")).strip().lower() == selected_volume.lower()),
                    None,
                )
                if not matched_variant:
                    db.rollback()
                    raise HTTPException(
                        status_code=400,
                        detail=f"Selected variant '{selected_volume}' is not available for '{prod.name}'.",
                    )
            else:
                matched_variant = variants[0]
                selected_volume = str(matched_variant.get("label", prod.volume))

        if matched_variant is not None:
            v_stock = int(matched_variant.get("stock_count") or 0)
            if not prod.in_stock or v_stock <= 0:
                db.rollback()
                raise HTTPException(
                    status_code=400,
                    detail=f"'{prod.name} ({matched_variant.get('label')})' is currently out of stock.",
                )
            if v_stock < qty:
                db.rollback()
                raise HTTPException(
                    status_code=409,
                    detail=f"Only {v_stock} unit(s) of '{prod.name} ({matched_variant.get('label')})' remaining.",
                )

            matched_variant["stock_count"] = v_stock - qty
            new_total_stock = sum(int(v.get("stock_count") or 0) for v in variants)
            # Atomic conditional check ensures no concurrent oversell
            updated_rows = (
                db.query(Product)
                .filter(Product.id == pid, Product.in_stock == True, Product.stock_count >= qty)
                .update(
                    {
                        Product.variants: json.dumps(variants),
                        Product.stock_count: new_total_stock,
                        Product.in_stock: new_total_stock > 0,
                    },
                    synchronize_session=False,
                )
            )
            if updated_rows != 1:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"'{prod.name}' just sold out or has insufficient stock.",
                )
            db.refresh(prod)
            unit_price = round(float(matched_variant["price"]), 2)
        else:
            if not prod.in_stock or (prod.stock_count or 0) <= 0:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"'{prod.name}' is currently out of stock.",
                )
            if (prod.stock_count or 0) < qty:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Only {prod.stock_count} unit(s) of '{prod.name}' remaining in stock.",
                )

            updated_rows = (
                db.query(Product)
                .filter(
                    Product.id == pid,
                    Product.in_stock == True,
                    Product.stock_count >= qty,
                )
                .update(
                    {
                        Product.stock_count: Product.stock_count - qty,
                        Product.in_stock: case(
                            (Product.stock_count - qty <= 0, False),
                            else_=Product.in_stock,
                        ),
                    },
                    synchronize_session=False,
                )
            )
            if updated_rows != 1:
                db.rollback()
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"'{prod.name}' just sold out or has insufficient stock.",
                )
            db.refresh(prod)
            unit_price = round(float(prod.price), 2)

        subtotal = round(subtotal + unit_price * qty, 2)
        server_items.append(
            {
                "product": {
                    "id": prod.id,
                    "name": prod.name,
                    "subTitle": prod.sub_title,
                    "category": prod.category,
                    "price": unit_price,
                    "volume": selected_volume or prod.volume,
                    "image": prod.image,
                },
                "quantity": qty,
                "selectedVolume": selected_volume or prod.volume,
            }
        )

    # Validate coupon purely on server
    discount = 0.0
    applied_coupon: Optional[Coupon] = None
    if coupon_code and coupon_code.strip():
        code = coupon_code.strip().upper()
        coupon = db.query(Coupon).filter(Coupon.code == code).first()
        if not coupon or not coupon.is_active:
            db.rollback()
            raise HTTPException(status_code=400, detail="Invalid or inactive coupon code.")
        if subtotal < float(coupon.min_order or 0.0):
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=f"Coupon '{code}' requires a minimum subtotal of ${float(coupon.min_order):.2f}.",
            )
        expires_at = getattr(coupon, "expires_at", None)
        if expires_at and datetime.now(timezone.utc) > _as_utc(expires_at):
            db.rollback()
            raise HTTPException(status_code=400, detail=f"Coupon '{code}' has expired.")
        usage_limit = getattr(coupon, "usage_limit", None)
        used_count = getattr(coupon, "used_count", 0) or 0
        if usage_limit is not None and used_count >= usage_limit:
            db.rollback()
            raise HTTPException(status_code=400, detail=f"Coupon '{code}' usage limit has been reached.")

        if usage_limit is not None:
            claimed = (
                db.query(Coupon)
                .filter(
                    Coupon.code == code,
                    Coupon.is_active == True,
                    Coupon.used_count < Coupon.usage_limit,
                )
                .update({Coupon.used_count: Coupon.used_count + 1}, synchronize_session=False)
            )
            if claimed != 1:
                db.rollback()
                raise HTTPException(status_code=400, detail=f"Coupon '{code}' usage limit has been reached.")
        else:
            db.query(Coupon).filter(Coupon.code == code).update(
                {Coupon.used_count: Coupon.used_count + 1}, synchronize_session=False
            )

        discount = round((subtotal * float(coupon.discount_percent)) / 100.0, 2)
        applied_coupon = coupon

    shipping_fee = (
        0.0
        if subtotal == 0 or subtotal >= FREE_SHIPPING_THRESHOLD_USD
        else STANDARD_SHIPPING_FEE_USD
    )
    total = round(max(0.0, subtotal - discount + shipping_fee), 2)
    return server_items, subtotal, shipping_fee, discount, total, applied_coupon
