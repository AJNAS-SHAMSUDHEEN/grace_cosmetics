from datetime import datetime
import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class ShippingAddressInput(BaseModel):
    fullName: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=8, max_length=20)
    streetAddress: str = Field(..., min_length=4, max_length=200)
    apartment: Optional[str] = Field(None, max_length=100)
    city: str = Field(..., min_length=2, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    postalCode: str = Field(..., min_length=3, max_length=12)
    country: str = Field("India", min_length=2, max_length=60)

    @field_validator("phone")
    @classmethod
    def check_phone(cls, v: str) -> str:
        digits = re.sub(r"[\s\-()+]", "", v)
        if not digits.isdigit() or not (8 <= len(digits) <= 15):
            raise ValueError("Enter a valid phone number (8-15 digits).")
        return v.strip()

    @model_validator(mode="after")
    def check_postal_code(self):
        country_norm = (self.country or "").strip().lower()
        pin = self.postalCode.strip()
        if country_norm in ("india", "in"):
            if not re.fullmatch(r"[1-9][0-9]{5}", pin):
                raise ValueError("Enter a valid 6-digit Indian PIN code (e.g. 682001).")
        elif not re.fullmatch(r"[A-Za-z0-9\s\-]{3,12}", pin):
            raise ValueError("Enter a valid postal / ZIP code.")
        self.postalCode = pin
        return self


class ProductRefInput(BaseModel):
    id: str = Field(..., min_length=1, max_length=120)


class OrderItemInput(BaseModel):
    product_id: Optional[str] = Field(None, min_length=1, max_length=120)
    product: Optional[ProductRefInput] = None
    quantity: int = Field(..., ge=1, le=50)
    selectedVolume: Optional[str] = Field(None, max_length=60)

    def resolved_product_id(self) -> str:
        pid = self.product_id or (self.product.id if self.product else "")
        if not pid:
            raise ValueError("Each item must specify product_id or product.id.")
        return pid


class OrderCreate(BaseModel):
    customer_name: Optional[str] = Field(None, min_length=2, max_length=100)
    customer_email: Optional[EmailStr] = None
    customer_phone: Optional[str] = Field(None, min_length=8, max_length=20)
    shipping_address: ShippingAddressInput
    items: List[OrderItemInput] = Field(..., min_length=1, max_length=50)
    payment_method: str = Field("cod")
    coupon_code: Optional[str] = Field(None, max_length=40)
    notes: Optional[str] = Field(None, max_length=500)
    currency_code: str = Field("USD", max_length=6)
    idempotency_key: Optional[str] = Field(None, max_length=100)


class OrderStatusUpdate(BaseModel):
    order_status: str
    courier_name: Optional[str] = Field(None, max_length=80)
    tracking_number: Optional[str] = Field(None, max_length=80)
    tracking_url: Optional[str] = Field(None, max_length=300)


class OrderResponse(BaseModel):
    id: int
    order_number: str
    user_id: Optional[str] = None
    customer_name: str
    customer_email: str
    customer_phone: str
    shipping_address: Dict[str, Any]
    items: List[Dict[str, Any]]
    subtotal: float
    shipping_fee: float
    discount: float
    tax_amount: float = 0.0
    total: float
    currency_code: str = "USD"
    exchange_rate: float = 1.0
    payment_method: str
    payment_status: str
    order_status: str
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    courier_name: Optional[str] = None
    tracking_number: Optional[str] = None
    tracking_url: Optional[str] = None
    refund_status: Optional[str] = None
    refund_amount: float = 0.0
    estimated_delivery: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PublicOrderTrackingResponse(BaseModel):
    order_number: str
    order_status: str
    payment_status: str
    estimated_delivery: str
    destination_city: str
    destination_country: str
    courier_name: Optional[str] = None
    tracking_number: Optional[str] = None
    tracking_url: Optional[str] = None
    items_count: int
    created_at: Optional[datetime] = None
