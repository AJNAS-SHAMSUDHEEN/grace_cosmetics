from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base

class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True, index=True)
    brand = Column(String, default="", index=True)
    name = Column(String, nullable=False, index=True)
    sub_title = Column(String, nullable=False)
    category = Column(String, nullable=False, index=True)
    price = Column(Float, nullable=False)
    original_price = Column(Float, nullable=True)
    rating = Column(Float, default=5.0)
    review_count = Column(Integer, default=1)
    volume = Column(String, default="50ml")
    tag = Column(String, nullable=True)
    image = Column(String, nullable=False)
    gallery = Column(Text, default="[]")  # JSON string
    description = Column(Text, default="")
    short_description = Column(Text, default="")
    key_benefits = Column(Text, default="[]")  # JSON string
    ingredients_list = Column(Text, default="[]")  # JSON string
    active_compounds = Column(Text, default="[]")  # JSON string
    usage_directions = Column(Text, default="Apply gently onto clean face morning and evening.")
    skin_type = Column(Text, default='["All Skin Types"]')  # JSON string
    texture = Column(String, default="Silky Liquid")
    product_details = Column(Text, default="")
    in_stock = Column(Boolean, default=True)
    stock_count = Column(Integer, default=50)
    variants = Column(Text, default="[]")  # JSON string of [{label, price, original_price, stock_count}]
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    reviews = relationship("Review", back_populates="product", cascade="all, delete-orphan")

class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    user_name = Column(String, nullable=False)
    user_email = Column(String, nullable=True)
    rating = Column(Float, default=5.0)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", back_populates="reviews")
