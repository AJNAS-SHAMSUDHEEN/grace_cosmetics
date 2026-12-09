from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CouponBase(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    discount_percent: float = Field(..., gt=0, le=90)
    min_order: float = Field(0.0, ge=0)
    description: str = Field("", max_length=200)
    is_active: bool = True
    expires_at: Optional[datetime] = None
    usage_limit: Optional[int] = Field(None, ge=1)


class CouponCreate(CouponBase):
    pass


class CouponResponse(CouponBase):
    used_count: int = 0
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CouponValidate(BaseModel):
    code: str
    subtotal: float = Field(..., ge=0)


class CouponValidationResult(BaseModel):
    valid: bool
    discount_amount: float
    discount_percent: float
    message: str
