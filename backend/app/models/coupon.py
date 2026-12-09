from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String
from app.database import Base


class Coupon(Base):
    __tablename__ = "coupons"

    code = Column(String, primary_key=True, index=True)
    discount_percent = Column(Float, nullable=False)
    min_order = Column(Float, default=0.0)
    description = Column(String, default="")
    is_active = Column(Boolean, default=True)
    expires_at = Column(DateTime, nullable=True)
    usage_limit = Column(Integer, nullable=True)
    used_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
