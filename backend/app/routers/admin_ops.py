from datetime import datetime, timezone
import json
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.operations import AdminAuditLog, Banner, Category, ReturnRequest
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.services.audit import dispatch_order_notification, log_admin_action
from app.services.auth import get_current_admin, get_current_user
from app.services.pricing import restore_order_items_stock

router = APIRouter(tags=["Returns, Refunds & Admin Operations"])

RETURN_STAGES = {"requested", "approved", "rejected", "picked_up", "checked", "refunded"}
RETURN_TRANSITIONS = {
    "requested": {"approved", "rejected"},
    "approved": {"picked_up", "refunded"},
    "picked_up": {"checked"},
    "checked": {"refunded", "rejected"},
    "rejected": set(),
    "refunded": set(),
}


class ReturnCreateRequest(BaseModel):
    reason: str = Field(..., min_length=5, max_length=500)


class ReturnUpdateRequest(BaseModel):
    status: str
    admin_notes: Optional[str] = Field(None, max_length=500)


class BannerCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=120)
    subtitle: str = Field("", max_length=240)
    image_url: str = Field("", max_length=300)
    link_url: str = Field("/catalog", max_length=200)
    is_active: bool = True
    sort_order: int = 0


def _format_return(r: ReturnRequest) -> dict:
    return {
        "id": r.id,
        "order_id": r.order_id,
        "order_number": r.order_number,
        "user_id": r.user_id,
        "reason": r.reason,
        "status": r.status,
        "refund_amount": r.refund_amount,
        "admin_notes": r.admin_notes,
        "created_at": r.created_at,
        "updated_at": r.updated_at,
    }


@router.post("/api/orders/{order_id}/return")
def create_return_request(
    order_id: int,
    payload: ReturnCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_owner = (
        order.user_id == current_user.uid
        or (order.customer_email or "").lower() == current_user.email.lower()
    )
    if current_user.role != "admin" and not is_owner:
        raise HTTPException(status_code=403, detail="Access denied")

    if (order.order_status or "").lower() != "delivered":
        raise HTTPException(
            status_code=400,
            detail="Returns can only be requested after the order has been delivered.",
        )

    existing = (
        db.query(ReturnRequest)
        .filter(ReturnRequest.order_id == order.id, ReturnRequest.status != "rejected")
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="A return request already exists for this order.")

    ret = ReturnRequest(
        order_id=order.id,
        order_number=order.order_number,
        user_id=current_user.uid,
        reason=payload.reason.strip(),
        status="requested",
        refund_amount=float(order.total),
    )
    db.add(ret)
    dispatch_order_notification(db, order, "return_requested")
    db.commit()
    db.refresh(ret)
    return _format_return(ret)


@router.get("/api/orders/returns/my")
def get_my_returns(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ReturnRequest)
        .filter(ReturnRequest.user_id == current_user.uid)
        .order_by(ReturnRequest.created_at.desc())
        .all()
    )
    return [_format_return(r) for r in rows]


@router.get("/api/admin/returns")
def admin_list_returns(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(ReturnRequest).order_by(ReturnRequest.created_at.desc()).all()
    return [_format_return(r) for r in rows]


@router.patch("/api/admin/returns/{return_id}")
def admin_update_return(
    return_id: int,
    payload: ReturnUpdateRequest,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    ret = db.query(ReturnRequest).filter(ReturnRequest.id == return_id).first()
    if not ret:
        raise HTTPException(status_code=404, detail="Return request not found")

    next_status = payload.status.strip().lower()
    if next_status not in RETURN_STAGES:
        raise HTTPException(status_code=400, detail="Invalid return stage.")

    curr_status = (ret.status or "requested").lower()
    if next_status != curr_status and next_status not in RETURN_TRANSITIONS.get(curr_status, set()):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid return transition from '{curr_status}' to '{next_status}'.",
        )

    order = db.query(Order).filter(Order.id == ret.order_id).first()

    if next_status == "refunded" and curr_status != "refunded" and order:
        items = json.loads(order.items) if isinstance(order.items, str) else (order.items or [])
        restore_order_items_stock(db, items)
        order.refund_status = "refunded"
        order.refund_amount = float(ret.refund_amount)
        if order.payment_status == "paid":
            order.payment_status = "refunded"
        order.updated_at = datetime.now(timezone.utc)
        dispatch_order_notification(db, order, "return_refunded")

    ret.status = next_status
    if payload.admin_notes is not None:
        ret.admin_notes = payload.admin_notes.strip()
    ret.updated_at = datetime.now(timezone.utc)

    log_admin_action(
        db,
        current_admin,
        action=f"return_{next_status}",
        target_type="return_request",
        target_id=str(ret.id),
        details=f"Order #{ret.order_number} -> {next_status}",
    )
    db.commit()
    db.refresh(ret)
    return _format_return(ret)


@router.get("/api/admin/customers")
def admin_list_customers(
    search: Optional[str] = Query(None),
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(User).filter(User.role == "customer")
    if search:
        term = f"%{search.strip()}%"
        query = query.filter((User.email.ilike(term)) | (User.display_name.ilike(term)))
    users = query.order_by(User.created_at.desc()).all()
    results = []
    for u in users:
        order_count = db.query(Order).filter(Order.user_id == u.uid).count()
        results.append(
            {
                "id": u.id,
                "uid": u.uid,
                "email": u.email,
                "display_name": u.display_name,
                "phone": u.phone,
                "is_active": u.is_active,
                "orders_count": order_count,
                "created_at": u.created_at,
            }
        )
    return results


@router.patch("/api/admin/customers/{uid}/toggle-active")
def admin_toggle_customer_active(
    uid: str,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.uid == uid, User.role == "customer").first()
    if not user:
        raise HTTPException(status_code=404, detail="Customer not found")
    user.is_active = not bool(user.is_active)
    log_admin_action(
        db,
        current_admin,
        action="customer_toggle_active",
        target_type="user",
        target_id=user.uid,
        details=f"is_active={user.is_active}",
    )
    db.commit()
    return {"uid": user.uid, "is_active": user.is_active}


@router.get("/api/admin/audit-logs")
def admin_list_audit_logs(
    limit: int = Query(50, ge=1, le=200),
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    logs = (
        db.query(AdminAuditLog)
        .order_by(AdminAuditLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": log.id,
            "admin_email": log.admin_email,
            "action": log.action,
            "target_type": log.target_type,
            "target_id": log.target_id,
            "details": log.details,
            "created_at": log.created_at,
        }
        for log in logs
    ]


@router.get("/api/banners")
def list_banners(db: Session = Depends(get_db)):
    return db.query(Banner).filter(Banner.is_active == True).order_by(Banner.sort_order.asc()).all()


@router.get("/api/admin/banners")
def admin_list_banners(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return db.query(Banner).order_by(Banner.sort_order.asc(), Banner.id.desc()).all()


@router.post("/api/admin/banners")
def create_banner(
    payload: BannerCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    b = Banner(**payload.model_dump())
    db.add(b)
    db.flush()
    log_admin_action(db, current_admin, "banner_create", "banner", str(b.id), payload.title)
    db.commit()
    db.refresh(b)
    return b


@router.delete("/api/admin/banners/{banner_id}")
def delete_banner(
    banner_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    b = db.query(Banner).filter(Banner.id == banner_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Banner not found")
    db.delete(b)
    log_admin_action(db, current_admin, "banner_delete", "banner", str(banner_id), b.title)
    db.commit()
    return {"deleted": True}


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=60)
    description: str = Field("", max_length=200)
    is_active: bool = True
    sort_order: int = 0


def _ensure_default_categories(db: Session) -> None:
    if db.query(Category).count() == 0:
        defaults = [
            "Skincare",
            "Serums",
            "Moisturizers",
            "Cleansers",
            "Sunscreen",
            "Face Masks",
            "Beauty Essentials",
        ]
        for idx, name in enumerate(defaults):
            slug = name.lower().replace(" ", "-")
            db.add(Category(name=name, slug=slug, is_active=True, sort_order=idx))
        db.commit()


@router.get("/api/categories")
def list_categories(db: Session = Depends(get_db)):
    _ensure_default_categories(db)
    return db.query(Category).filter(Category.is_active == True).order_by(Category.sort_order.asc(), Category.name.asc()).all()


@router.post("/api/admin/categories")
def create_category(
    payload: CategoryCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ensure_default_categories(db)
    clean_name = payload.name.strip()
    slug = "-".join(clean_name.lower().split())
    existing = db.query(Category).filter((Category.name.ilike(clean_name)) | (Category.slug == slug)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category already exists.")
    cat = Category(
        name=clean_name,
        slug=slug,
        description=payload.description.strip(),
        is_active=payload.is_active,
        sort_order=payload.sort_order,
    )
    db.add(cat)
    db.flush()
    log_admin_action(db, current_admin, "category_create", "category", str(cat.id), clean_name)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/api/admin/categories/{category_id}")
def delete_category(
    category_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    log_admin_action(db, current_admin, "category_delete", "category", str(cat.id), cat.name)
    db.delete(cat)
    db.commit()
    return {"deleted": True}


@router.post("/api/admin/orders/{order_id}/mark-refunded")
def mark_order_refunded(
    order_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if (order.refund_status or "").lower() == "refunded":
        return {"id": order.id, "order_number": order.order_number, "refund_status": "refunded", "payment_status": order.payment_status}
    order.refund_status = "refunded"
    order.refund_amount = float(order.refund_amount or order.total)
    if order.payment_status == "paid":
        order.payment_status = "refunded"
    order.updated_at = datetime.now(timezone.utc)
    log_admin_action(db, current_admin, "order_mark_refunded", "order", str(order.id), f"Refunded #{order.order_number}")
    dispatch_order_notification(db, order, "order_refunded")
    db.commit()
    return {"id": order.id, "order_number": order.order_number, "refund_status": order.refund_status, "payment_status": order.payment_status}
