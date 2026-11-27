from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime

class ProductBase(BaseModel):
    name: str
    sub_title: str
    category: str
    price: float
    original_price: Optional[float] = None
    rating: float = 5.0
    review_count: int = 1
    volume: str = "50ml"
    tag: Optional[str] = None
    image: str
    gallery: Optional[List[str]] = []
    description: str = ""
    short_description: str = ""
    key_benefits: Optional[List[str]] = []
    ingredients_list: Optional[List[str]] = []
    active_compounds: Optional[List[Any]] = []
    usage_directions: str = "Apply gently onto clean face morning and evening."
    skin_type: Optional[List[str]] = ["All Skin Types"]
    texture: str = "Silky Liquid"
    in_stock: bool = True
    stock_count: int = 50

class ProductCreate(ProductBase):
    id: Optional[str] = None

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    sub_title: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    original_price: Optional[float] = None
    rating: Optional[float] = None
    volume: Optional[str] = None
    tag: Optional[str] = None
    image: Optional[str] = None
    gallery: Optional[List[str]] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    in_stock: Optional[bool] = None
    stock_count: Optional[int] = None

class ProductResponse(ProductBase):
    id: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ReviewCreate(BaseModel):
    product_id: str
    rating: float
    comment: str
    user_name: Optional[str] = None

class ReviewResponse(BaseModel):
    id: int
    product_id: str
    user_name: str
    user_email: Optional[str] = None
    rating: float
    comment: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
