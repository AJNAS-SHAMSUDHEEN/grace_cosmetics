import json
import random
from typing import Optional, List
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.order import Order
from app.models.user import User
from app.schemas.order import OrderCreate, OrderStatusUpdate, OrderResponse
from app.services.auth import get_current_user, get_current_admin, get_optional_user

router = APIRouter(prefix="/api/orders", tags=["Orders & Checkout"])

def _format_order(o: Order) -> dict:
    return {
        "id": o.id,
        "order_number": o.order_number,
        "user_id": o.user_id,
        "customer_name": o.customer_name,
        "customer_email": o.customer_email,
        "customer_phone": o.customer_phone,
        "shipping_address": json.loads(o.shipping_address) if isinstance(o.shipping_address, str) else o.shipping_address,
        "items": json.loads(o.items) if isinstance(o.items, str) else o.items,
        "subtotal": o.subtotal,
        "shipping_fee": o.shipping_fee,
        "discount": o.discount,
        "total": o.total,
        "payment_method": o.payment_method,
        "payment_status": o.payment_status,
        "order_status": o.order_status,
        "coupon_code": o.coupon_code,
        "notes": o.notes,
        "estimated_delivery": o.estimated_delivery,
        "created_at": o.created_at,
        "updated_at": o.updated_at,
    }

@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def place_order(
    order_in: OrderCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    # Generate unique order number (e.g. GBS-98241)
    random_code = random.randint(10000, 99999)
    order_number = f"GBS-{random_code}"

    # Calculate delivery date (3-5 business days)
    now = datetime.now(timezone.utc)
    est_date = now + timedelta(days=4)
    estimated_delivery = est_date.strftime("%b %d, %Y")

    new_order = Order(
        order_number=order_number,
        user_id=current_user.uid if current_user else None,
        customer_name=order_in.customer_name,
        customer_email=order_in.customer_email.lower(),
        customer_phone=order_in.customer_phone,
        shipping_address=json.dumps(order_in.shipping_address),
        items=json.dumps(order_in.items),
        subtotal=order_in.subtotal,
        shipping_fee=order_in.shipping_fee,
        discount=order_in.discount,
        total=order_in.total,
        payment_method=order_in.payment_method,
        payment_status="paid" if order_in.payment_method == "card_test" else "pending",
        order_status="processing",
        coupon_code=order_in.coupon_code,
        notes=order_in.notes,
        estimated_delivery=estimated_delivery,
    )

    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    return _format_order(new_order)

@router.get("/my", response_model=List[OrderResponse])
def get_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    orders = db.query(Order).filter(
        (Order.user_id == current_user.uid) | (Order.customer_email == current_user.email.lower())
    ).order_by(Order.created_at.desc()).all()
    return [_format_order(o) for o in orders]

@router.get("/track/{order_number}", response_model=OrderResponse)
def track_order_by_number(order_number: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_number.ilike(order_number)).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return _format_order(order)

@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        (Order.id == int(order_id) if order_id.isdigit() else False) |
        (Order.order_number == order_id)
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return _format_order(order)

# Admin Endpoints
@router.get("", response_model=List[OrderResponse])
def get_all_orders(
    status_filter: Optional[str] = Query(None, description="processing | shipped | delivered | cancelled"),
    search: Optional[str] = Query(None),
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Order)
    if status_filter and status_filter.lower() != "all":
        query = query.filter(Order.order_status == status_filter.lower())
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Order.order_number.ilike(search_term)) |
            (Order.customer_name.ilike(search_term)) |
            (Order.customer_email.ilike(search_term))
        )
    orders = query.order_by(Order.created_at.desc()).all()
    return [_format_order(o) for o in orders]

@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    status_in: OrderStatusUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.order_status = status_in.order_status.lower()
    order.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(order)
    return _format_order(order)
