from sqlalchemy import Column, String, Float, Boolean, DateTime
from datetime import datetime, timezone
from app.database import Base

class Coupon(Base):
    __tablename__ = "coupons"

    code = Column(String, primary_key=True, index=True)
    discount_percent = Column(Float, nullable=False)
    min_order = Column(Float, default=0.0)
    description = Column(String, default="")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
