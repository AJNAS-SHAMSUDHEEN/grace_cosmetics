from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, Field


class ProductVariant(BaseModel):
    label: str = Field(..., min_length=1, max_length=60)
    price: float = Field(..., gt=0)
    original_price: Optional[float] = Field(None, gt=0)
    stock_count: int = Field(0, ge=0)


class ProductBase(BaseModel):
    brand: str = ""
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
    product_details: str = ""
    in_stock: bool = True
    stock_count: int = 50
    variants: Optional[List[ProductVariant]] = []


class ProductCreate(ProductBase):
    id: Optional[str] = None


class ProductUpdate(BaseModel):
    brand: Optional[str] = None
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
    key_benefits: Optional[List[str]] = None
    ingredients_list: Optional[List[str]] = None
    active_compounds: Optional[List[Any]] = None
    usage_directions: Optional[str] = None
    skin_type: Optional[List[str]] = None
    texture: Optional[str] = None
    product_details: Optional[str] = None
    in_stock: Optional[bool] = None
    stock_count: Optional[int] = None
    variants: Optional[List[ProductVariant]] = None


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
