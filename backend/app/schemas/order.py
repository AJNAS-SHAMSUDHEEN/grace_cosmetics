from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any, Dict
from datetime import datetime

class OrderCreate(BaseModel):
    customer_name: str
    customer_email: EmailStr
    customer_phone: str
    shipping_address: Dict[str, Any]
    items: List[Dict[str, Any]]
    subtotal: float
    shipping_fee: float = 0.0
    discount: float = 0.0
    total: float
    payment_method: str = "card_test"  # "cod" or "card_test"
    payment_status: str = "pending"
    coupon_code: Optional[str] = None
    notes: Optional[str] = None

class OrderStatusUpdate(BaseModel):
    order_status: str  # "processing", "shipped", "delivered", "cancelled"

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
    total: float
    payment_method: str
    payment_status: str
    order_status: str
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    estimated_delivery: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
