from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.database import Base


class PaymentTransaction(Base):
    __tablename__ = "payment_transactions"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    order_number = Column(String, index=True, nullable=False)
    provider = Column(String, default="test_gateway", nullable=False)
    gateway_order_id = Column(String, unique=True, index=True, nullable=False)
    gateway_payment_id = Column(String, unique=True, index=True, nullable=True)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="USD", nullable=False)
    status = Column(String, default="created", nullable=False)  # created | paid | failed
    signature_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class WebhookEvent(Base):
    __tablename__ = "webhook_events"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String, unique=True, index=True, nullable=False)
    provider = Column(String, default="test_gateway", nullable=False)
    event_type = Column(String, nullable=False)
    payload = Column(Text, nullable=False)
    processed_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
