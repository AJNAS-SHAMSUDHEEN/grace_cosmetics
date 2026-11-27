from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.product import Product
from app.models.order import Order
from app.models.user import User
from app.services.auth import get_current_admin

router = APIRouter(prefix="/api/admin/analytics", tags=["Admin Operations & Analytics"])

@router.get("")
def get_analytics(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    orders = db.query(Order).all()
    products = db.query(Product).all()
    users = db.query(User).all()

    total_revenue = sum(o.total for o in orders if o.order_status != "cancelled")
    total_orders = len(orders)
    total_products = len(products)
    total_customers = len([u for u in users if u.role == "customer"])
    processing_count = len([o for o in orders if o.order_status == "processing"])
    shipped_count = len([o for o in orders if o.order_status == "shipped"])
    delivered_count = len([o for o in orders if o.order_status == "delivered"])

    # Category counts
    category_counts = {}
    for p in products:
        category_counts[p.category] = category_counts.get(p.category, 0) + 1

    return {
        "total_revenue": round(total_revenue, 2),
        "total_orders": total_orders,
        "total_products": total_products,
        "total_customers": total_customers,
        "processing_orders_count": processing_count,
        "shipped_orders_count": shipped_count,
        "delivered_orders_count": delivered_count,
        "category_breakdown": category_counts,
    }
