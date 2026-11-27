from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CouponBase(BaseModel):
    code: str
    discount_percent: float
    min_order: float = 0.0
    description: str = ""
    is_active: bool = True

class CouponCreate(CouponBase):
    pass

class CouponResponse(CouponBase):
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class CouponValidate(BaseModel):
    code: str
    subtotal: float

class CouponValidationResult(BaseModel):
    valid: bool
    discount_amount: float
    discount_percent: float
    message: str
