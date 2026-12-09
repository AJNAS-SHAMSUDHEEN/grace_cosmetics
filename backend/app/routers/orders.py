from datetime import datetime, timedelta, timezone
import json
import os
import secrets
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderStatusUpdate,
    PublicOrderTrackingResponse,
)
from app.services.audit import dispatch_order_notification, log_admin_action
from app.services.auth import get_current_admin, get_current_user
from app.services.pricing import (
    SUPPORTED_CURRENCIES,
    calculate_and_reserve_order,
    release_expired_unpaid_orders,
    resolve_currency_and_rate,
    restore_order_items_stock,
)

ALLOWED_ORDER_STATUSES = {
    "pending",
    "confirmed",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "processing",
}
CANCELLABLE_STATUSES = {"pending", "confirmed", "packed", "processing"}

router = APIRouter(prefix="/api/orders", tags=["Orders & Checkout"])


def _format_order(o: Order) -> dict:
    return {
        "id": o.id,
        "order_number": o.order_number,
        "user_id": o.user_id,
        "customer_name": o.customer_name,
        "customer_email": o.customer_email,
        "customer_phone": o.customer_phone,
        "shipping_address": json.loads(o.shipping_address)
        if isinstance(o.shipping_address, str)
        else o.shipping_address,
        "items": json.loads(o.items) if isinstance(o.items, str) else o.items,
        "subtotal": o.subtotal,
        "shipping_fee": o.shipping_fee,
        "discount": o.discount,
        "tax_amount": getattr(o, "tax_amount", 0.0) or 0.0,
        "total": o.total,
        "currency_code": getattr(o, "currency_code", "USD") or "USD",
        "exchange_rate": getattr(o, "exchange_rate", 1.0) or 1.0,
        "payment_method": o.payment_method,
        "payment_status": o.payment_status,
        "order_status": o.order_status,
        "coupon_code": o.coupon_code,
        "notes": o.notes,
        "courier_name": getattr(o, "courier_name", None),
        "tracking_number": getattr(o, "tracking_number", None),
        "tracking_url": getattr(o, "tracking_url", None),
        "refund_status": getattr(o, "refund_status", None),
        "refund_amount": getattr(o, "refund_amount", 0.0) or 0.0,
        "estimated_delivery": o.estimated_delivery,
        "created_at": o.created_at,
        "updated_at": o.updated_at,
    }


def _generate_unique_order_number(db: Session) -> str:
    for _ in range(15):
        candidate = f"GBS-{10000 + secrets.randbelow(90000)}"
        if not db.query(Order).filter(Order.order_number == candidate).first():
            return candidate
    return f"GBS-{secrets.token_hex(4).upper()}"


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def place_order(
    order_in: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    release_expired_unpaid_orders(db)

    # Idempotency check prevents duplicate orders on double-clicks / network retries
    if order_in.idempotency_key:
        existing_idem = (
            db.query(Order)
            .filter(
                Order.idempotency_key == order_in.idempotency_key,
                Order.user_id == current_user.uid,
            )
            .first()
        )
        if existing_idem:
            return _format_order(existing_idem)

    pm = (order_in.payment_method or "cod").strip().lower()
    if pm not in ("cod", "card_test", "online_test", "upi_test"):
        raise HTTPException(status_code=400, detail="Unsupported payment method.")

    currency_code, exchange_rate = resolve_currency_and_rate(order_in.currency_code)

    # Compute subtotal, discount, shipping, total on server and atomically decrement stock
    server_items, subtotal, shipping_fee, discount, total, applied_coupon = calculate_and_reserve_order(
        db=db,
        requested_items=order_in.items,
        coupon_code=order_in.coupon_code,
    )

    order_number = _generate_unique_order_number(db)
    now = datetime.now(timezone.utc)
    est_date = now + timedelta(days=4)
    estimated_delivery = est_date.strftime("%b %d, %Y")

    # Never trust client payment_status; payment verification happens only via verify/webhook
    initial_payment_status = "pending"
    initial_order_status = "confirmed" if pm == "cod" else "pending"
    reserved_until = None if pm == "cod" else now + timedelta(minutes=15)

    customer_name = (order_in.customer_name or current_user.display_name or order_in.shipping_address.fullName).strip()
    customer_email = (order_in.customer_email or current_user.email).strip().lower()
    customer_phone = (order_in.customer_phone or current_user.phone or order_in.shipping_address.phone).strip()

    new_order = Order(
        order_number=order_number,
        user_id=current_user.uid,
        customer_name=customer_name,
        customer_email=customer_email,
        customer_phone=customer_phone,
        shipping_address=json.dumps(order_in.shipping_address.model_dump()),
        items=json.dumps(server_items),
        subtotal=subtotal,
        shipping_fee=shipping_fee,
        discount=discount,
        tax_amount=0.0,
        total=total,
        currency_code=currency_code,
        exchange_rate=exchange_rate,
        payment_method=pm,
        payment_status=initial_payment_status,
        order_status=initial_order_status,
        coupon_code=applied_coupon.code if applied_coupon else None,
        notes=order_in.notes,
        idempotency_key=order_in.idempotency_key,
        stock_reserved_until=reserved_until,
        estimated_delivery=estimated_delivery,
    )

    db.add(new_order)
    db.flush()
    dispatch_order_notification(db, new_order, "order_placed")
    db.commit()
    db.refresh(new_order)
    return _format_order(new_order)


def _restore_order_stock_and_start_refund(db: Session, order: Order) -> None:
    items = json.loads(order.items) if isinstance(order.items, str) else (order.items or [])
    restore_order_items_stock(db, items)
    if order.payment_status == "paid":
        order.refund_status = "pending"
        order.refund_amount = float(order.total)


@router.post("/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Customer or Admin cancel before shipping; restores stock and initiates refund if paid."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_owner = (
        order.user_id == current_user.uid
        or (order.customer_email or "").lower() == current_user.email.lower()
    )
    if current_user.role != "admin" and not is_owner:
        raise HTTPException(status_code=403, detail="Access denied")

    curr_status = (order.order_status or "").lower()
    if curr_status == "cancelled":
        return _format_order(order)
    if curr_status not in CANCELLABLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Orders with status '{curr_status}' can no longer be cancelled.",
        )

    _restore_order_stock_and_start_refund(db, order)
    order.order_status = "cancelled"
    order.updated_at = datetime.now(timezone.utc)
    if current_user.role == "admin":
        log_admin_action(db, current_user, "order_cancel", "order", str(order.id), f"Cancelled #{order.order_number}")
    dispatch_order_notification(db, order, "order_cancelled")
    db.commit()
    db.refresh(order)
    return _format_order(order)


@router.get("/{order_id}/invoice")
def get_order_invoice(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_owner = (
        order.user_id == current_user.uid
        or (order.customer_email or "").lower() == current_user.email.lower()
    )
    if current_user.role != "admin" and not is_owner:
        raise HTTPException(status_code=403, detail="Access denied")

    addr = json.loads(order.shipping_address) if isinstance(order.shipping_address, str) else (order.shipping_address or {})
    items = json.loads(order.items) if isinstance(order.items, str) else (order.items or [])
    rate = float(getattr(order, "exchange_rate", 1.0) or 1.0)
    cur = getattr(order, "currency_code", "USD") or "USD"

    is_india = (addr.get("country") or "India").strip().lower() in ("india", "in")
    gst_rate = 18.0 if is_india else 0.0
    total_converted = round(float(order.total) * rate, 2)
    taxable_value = round(total_converted / (1.0 + gst_rate / 100.0), 2) if gst_rate > 0 else total_converted
    total_gst = round(total_converted - taxable_value, 2)

    return {
        "invoice_number": f"INV-{order.order_number}",
        "order_number": order.order_number,
        "issued_at": order.created_at,
        "seller": {
            "name": "Grace Beauty Store (G.B.S)",
            "gstin": os.getenv("STORE_GSTIN", "32AAACG0000A1Z5 (Sample GSTIN)"),
            "address": "Grace Beauty Studio, Marine Drive, Kochi, Kerala 682001, India",
            "hsn_code": "3304 (Skincare & Cosmetics)",
        },
        "customer": {
            "name": order.customer_name,
            "email": order.customer_email,
            "phone": order.customer_phone,
            "shipping_address": addr,
        },
        "currency_code": cur,
        "exchange_rate": rate,
        "items": items,
        "gst_rate_percent": gst_rate,
        "taxable_value": taxable_value,
        "cgst_amount": round(total_gst / 2, 2) if is_india else 0.0,
        "sgst_amount": round(total_gst / 2, 2) if is_india else 0.0,
        "total_gst": total_gst,
        "grand_total": total_converted,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
    }


@router.get("/my", response_model=List[OrderResponse])
def get_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    release_expired_unpaid_orders(db)
    orders = (
        db.query(Order)
        .filter(
            (Order.user_id == current_user.uid)
            | (Order.customer_email == current_user.email.lower())
        )
        .order_by(Order.created_at.desc())
        .all()
    )
    return [_format_order(o) for o in orders]


@router.get("/track/{order_number}", response_model=PublicOrderTrackingResponse)
def track_order_by_number(
    order_number: str,
    contact: str = Query(..., min_length=4, description="Customer email or phone used on order"),
    db: Session = Depends(get_db),
):
    """Masked order tracking requiring matching order_number + email/phone; never exposes PII."""
    release_expired_unpaid_orders(db)
    order = db.query(Order).filter(Order.order_number.ilike(order_number.strip())).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    clean_contact = contact.strip().lower()
    phone_digits = "".join(ch for ch in (order.customer_phone or "") if ch.isdigit())
    contact_digits = "".join(ch for ch in clean_contact if ch.isdigit())

    email_match = clean_contact == (order.customer_email or "").lower()
    phone_match = bool(contact_digits and len(contact_digits) >= 4 and phone_digits.endswith(contact_digits))

    if not (email_match or phone_match):
        raise HTTPException(status_code=403, detail="Verification details do not match this order.")

    addr = json.loads(order.shipping_address) if isinstance(order.shipping_address, str) else (order.shipping_address or {})
    items = json.loads(order.items) if isinstance(order.items, str) else (order.items or [])
    return PublicOrderTrackingResponse(
        order_number=order.order_number,
        order_status=order.order_status,
        payment_status=order.payment_status,
        estimated_delivery=order.estimated_delivery,
        destination_city=addr.get("city", ""),
        destination_country=addr.get("country", ""),
        courier_name=getattr(order, "courier_name", None),
        tracking_number=getattr(order, "tracking_number", None),
        tracking_url=getattr(order, "tracking_url", None),
        items_count=sum(int(it.get("quantity") or 1) for it in items),
        created_at=order.created_at,
    )


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    release_expired_unpaid_orders(db)
    order = (
        db.query(Order)
        .filter(
            (Order.id == int(order_id) if order_id.isdigit() else False)
            | (Order.order_number == order_id)
        )
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_owner = (
        order.user_id == current_user.uid
        or (order.customer_email or "").lower() == current_user.email.lower()
    )
    if current_user.role != "admin" and not is_owner:
        raise HTTPException(status_code=403, detail="Access denied: you do not own this order.")

    return _format_order(order)


# Admin Endpoints
@router.get("", response_model=List[OrderResponse])
def get_all_orders(
    status_filter: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    release_expired_unpaid_orders(db)
    query = db.query(Order)
    if status_filter and status_filter.lower() != "all":
        query = query.filter(Order.order_status == status_filter.lower())
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Order.order_number.ilike(search_term))
            | (Order.customer_name.ilike(search_term))
            | (Order.customer_email.ilike(search_term))
        )
    orders = query.order_by(Order.created_at.desc()).all()
    return [_format_order(o) for o in orders]


@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    status_in: OrderStatusUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    new_status = status_in.order_status.strip().lower()
    if new_status not in ALLOWED_ORDER_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid order status '{new_status}'.")

    prev_status = (order.order_status or "").lower()
    if new_status == "cancelled" and prev_status != "cancelled":
        _restore_order_stock_and_start_refund(db, order)

    if status_in.courier_name is not None:
        order.courier_name = status_in.courier_name.strip()
    if status_in.tracking_number is not None:
        order.tracking_number = status_in.tracking_number.strip()
    if status_in.tracking_url is not None:
        order.tracking_url = status_in.tracking_url.strip()

    order.order_status = new_status
    order.updated_at = datetime.now(timezone.utc)
    log_admin_action(
        db,
        current_admin,
        action="order_status_update",
        target_type="order",
        target_id=str(order.id),
        details=f"#{order.order_number}: {prev_status} -> {new_status}",
    )
    dispatch_order_notification(db, order, f"order_{new_status}")
    db.commit()
    db.refresh(order)
    return _format_order(order)
