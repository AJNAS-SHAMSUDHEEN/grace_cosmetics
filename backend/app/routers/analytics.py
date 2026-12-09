from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.services.auth import get_current_admin

router = APIRouter(prefix="/api/admin/analytics", tags=["Admin Operations & Analytics"])


@router.get("")
def get_analytics(
    low_stock_threshold: int = Query(10, ge=0, le=100),
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    orders = db.query(Order).all()
    products = db.query(Product).all()
    users = db.query(User).all()

    active_orders = [o for o in orders if o.order_status != "cancelled" and o.payment_status not in ("expired", "refunded")]
    total_revenue = sum(o.total for o in active_orders)
    paid_revenue = sum(o.total for o in active_orders if o.payment_status == "paid")

    total_orders = len(orders)
    total_products = len(products)
    total_customers = len([u for u in users if u.role == "customer"])

    processing_count = len([o for o in orders if o.order_status in ("pending", "confirmed", "packed", "processing")])
    shipped_count = len([o for o in orders if o.order_status in ("shipped", "out_for_delivery")])
    delivered_count = len([o for o in orders if o.order_status == "delivered"])

    low_stock_products = [
        {
            "id": p.id,
            "name": p.name,
            "category": p.category,
            "stock_count": int(p.stock_count or 0),
            "in_stock": bool(p.in_stock),
        }
        for p in products
        if not p.in_stock or (p.stock_count or 0) <= low_stock_threshold
    ]
    low_stock_products.sort(key=lambda item: item["stock_count"])

    category_counts = {}
    for p in products:
        category_counts[p.category] = category_counts.get(p.category, 0) + 1

    return {
        "total_revenue": round(total_revenue, 2),
        "paid_revenue": round(paid_revenue, 2),
        "total_orders": total_orders,
        "total_products": total_products,
        "total_customers": total_customers,
        "processing_orders_count": processing_count,
        "shipped_orders_count": shipped_count,
        "delivered_orders_count": delivered_count,
        "low_stock_count": len(low_stock_products),
        "low_stock_products": low_stock_products,
        "category_breakdown": category_counts,
    }
