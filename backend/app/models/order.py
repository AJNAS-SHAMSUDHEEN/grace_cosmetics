from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from datetime import datetime, timezone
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
    total = Column(Float, nullable=False)
    payment_method = Column(String, default="card_test")  # "cod" or "card_test"
    payment_status = Column(String, default="pending")  # "paid", "pending", "failed"
    order_status = Column(String, default="processing")  # "processing", "shipped", "delivered", "cancelled"
    coupon_code = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    estimated_delivery = Column(String, default="3-5 Business Days")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
