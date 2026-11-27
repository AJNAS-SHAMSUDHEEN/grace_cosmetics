from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.coupon import Coupon
from app.models.user import User
from app.schemas.coupon import CouponCreate, CouponResponse, CouponValidate, CouponValidationResult
from app.services.auth import get_current_admin

router = APIRouter(prefix="/api/coupons", tags=["Promotional Coupons"])

@router.get("", response_model=List[CouponResponse])
def get_coupons(db: Session = Depends(get_db)):
    return db.query(Coupon).all()

@router.post("/validate", response_model=CouponValidationResult)
def validate_coupon(val_in: CouponValidate, db: Session = Depends(get_db)):
    code = val_in.code.strip().upper()
    coupon = db.query(Coupon).filter(Coupon.code == code).first()

    if not coupon or not coupon.is_active:
        return CouponValidationResult(
            valid=False,
            discount_amount=0.0,
            discount_percent=0.0,
            message="Invalid or expired promotional code."
        )

    if val_in.subtotal < coupon.min_order:
        return CouponValidationResult(
            valid=False,
            discount_amount=0.0,
            discount_percent=coupon.discount_percent,
            message=f"This coupon requires a minimum subtotal of ${coupon.min_order:.2f}."
        )

    discount_amount = round((val_in.subtotal * coupon.discount_percent) / 100, 2)
    return CouponValidationResult(
        valid=True,
        discount_amount=discount_amount,
        discount_percent=coupon.discount_percent,
        message=f"Coupon applied: {coupon.discount_percent:.0f}% off (-${discount_amount:.2f})"
    )

@router.post("", response_model=CouponResponse, status_code=status.HTTP_201_CREATED)
def create_coupon(
    coupon_in: CouponCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    code = coupon_in.code.strip().upper()
    existing = db.query(Coupon).filter(Coupon.code == code).first()
    if existing:
        raise HTTPException(status_code=400, detail="A coupon with this code already exists")

    new_coupon = Coupon(
        code=code,
        discount_percent=coupon_in.discount_percent,
        min_order=coupon_in.min_order,
        description=coupon_in.description,
        is_active=coupon_in.is_active,
    )
    db.add(new_coupon)
    db.commit()
    db.refresh(new_coupon)
    return new_coupon

@router.delete("/{code}", status_code=status.HTTP_204_NO_CONTENT)
def delete_coupon(
    code: str,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    coupon = db.query(Coupon).filter(Coupon.code == code.strip().upper()).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")

    db.delete(coupon)
    db.commit()
    return None
