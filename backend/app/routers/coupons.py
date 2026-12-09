from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.coupon import Coupon
from app.models.user import User
from app.schemas.coupon import CouponCreate, CouponResponse, CouponValidate, CouponValidationResult
from app.services.audit import log_admin_action
from app.services.auth import get_current_admin

router = APIRouter(prefix="/api/coupons", tags=["Promotional Coupons"])


def _as_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


@router.get("", response_model=List[CouponResponse])
def get_coupons(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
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
            message="Invalid or inactive promotional code.",
        )

    expires_at = getattr(coupon, "expires_at", None)
    if expires_at and datetime.now(timezone.utc) > _as_utc(expires_at):
        return CouponValidationResult(
            valid=False,
            discount_amount=0.0,
            discount_percent=0.0,
            message="This promotional code has expired.",
        )

    usage_limit = getattr(coupon, "usage_limit", None)
    used_count = getattr(coupon, "used_count", 0) or 0
    if usage_limit is not None and used_count >= usage_limit:
        return CouponValidationResult(
            valid=False,
            discount_amount=0.0,
            discount_percent=0.0,
            message="This promotional code has reached its maximum usage limit.",
        )

    if val_in.subtotal < coupon.min_order:
        return CouponValidationResult(
            valid=False,
            discount_amount=0.0,
            discount_percent=coupon.discount_percent,
            message=f"This coupon requires a minimum subtotal of ${coupon.min_order:.2f}.",
        )

    discount_amount = round((val_in.subtotal * coupon.discount_percent) / 100, 2)
    return CouponValidationResult(
        valid=True,
        discount_amount=discount_amount,
        discount_percent=coupon.discount_percent,
        message=f"Coupon applied: {coupon.discount_percent:.0f}% off (-${discount_amount:.2f})",
    )


@router.post("", response_model=CouponResponse, status_code=status.HTTP_201_CREATED)
def create_coupon(
    coupon_in: CouponCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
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
        expires_at=coupon_in.expires_at,
        usage_limit=coupon_in.usage_limit,
        used_count=0,
    )
    db.add(new_coupon)
    log_admin_action(db, current_admin, "coupon_create", "coupon", code, f"{coupon_in.discount_percent}% off")
    db.commit()
    db.refresh(new_coupon)
    return new_coupon


@router.delete("/{code}", status_code=status.HTTP_204_NO_CONTENT)
def delete_coupon(
    code: str,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    coupon = db.query(Coupon).filter(Coupon.code == code.strip().upper()).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")

    log_admin_action(db, current_admin, "coupon_delete", "coupon", coupon.code, "Deleted coupon")
    db.delete(coupon)
    db.commit()
    return None
