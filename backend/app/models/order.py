from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, String, Text
from app.database import Base


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(String, nullable=True, index=True)
    customer_name = Column(String, nullable=False)
    customer_email = Column(String, nullable=False, index=True)
    customer_phone = Column(String, nullable=False)
    shipping_address = Column(Text, nullable=False)  # JSON string
    items = Column(Text, nullable=False)  # JSON string
    subtotal = Column(Float, nullable=False)
    shipping_fee = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    total = Column(Float, nullable=False)
    currency_code = Column(String, default="USD")
    exchange_rate = Column(Float, default=1.0)
    payment_method = Column(String, default="cod")  # "cod", "online_test", "card_test"
    payment_status = Column(String, default="pending")  # "paid", "pending", "failed", "expired", "refunded"
    order_status = Column(String, default="pending")  # "pending", "confirmed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"
    coupon_code = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    idempotency_key = Column(String, unique=True, index=True, nullable=True)
    courier_name = Column(String, nullable=True)
    tracking_number = Column(String, nullable=True)
    tracking_url = Column(String, nullable=True)
    refund_status = Column(String, nullable=True)
    refund_amount = Column(Float, default=0.0)
    stock_reserved_until = Column(DateTime, nullable=True)
    estimated_delivery = Column(String, default="3-5 Business Days")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
