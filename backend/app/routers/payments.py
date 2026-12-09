from datetime import datetime, timezone
import hashlib
import hmac
import json
import os
import secrets
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models.order import Order
from app.models.payment import PaymentTransaction, WebhookEvent
from app.models.product import Product
from app.models.user import User
from app.services.auth import get_current_user

router = APIRouter(prefix="/api/payments", tags=["Payments (Test Mode)"])


def _gateway_secret() -> bytes:
    return os.getenv("PAYMENT_WEBHOOK_SECRET", f"pay-test-{settings.SECRET_KEY}").encode("utf-8")


def sign_payment_payload(message: str) -> str:
    return hmac.new(_gateway_secret(), message.encode("utf-8"), hashlib.sha256).hexdigest()


class PaymentSessionRequest(BaseModel):
    order_id: int
    provider: str = Field("test_gateway", max_length=40)


class PaymentVerifyRequest(BaseModel):
    order_id: int
    gateway_order_id: str
    gateway_payment_id: str
    signature: str
    outcome: str = Field("paid")  # "paid" or "failed"


@router.post("/create-session")
def create_payment_session(
    payload: PaymentSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_owner = (
        order.user_id == current_user.uid
        or (order.customer_email or "").lower() == current_user.email.lower()
    )
    if current_user.role != "admin" and not is_owner:
        raise HTTPException(status_code=403, detail="Access denied")

    if order.payment_status == "paid":
        raise HTTPException(status_code=400, detail="This order is already paid.")
    if order.order_status == "cancelled":
        raise HTTPException(status_code=400, detail="Cannot pay for a cancelled/expired order.")

    gateway_order_id = f"gwy_ord_{secrets.token_hex(8)}"
    rate = float(getattr(order, "exchange_rate", 1.0) or 1.0)
    cur = getattr(order, "currency_code", "USD") or "USD"
    charge_amount = round(float(order.total) * rate, 2)

    tx = PaymentTransaction(
        order_id=order.id,
        order_number=order.order_number,
        provider=payload.provider,
        gateway_order_id=gateway_order_id,
        amount=charge_amount,
        currency=cur,
        status="created",
        signature_verified=False,
    )
    db.add(tx)
    db.commit()

    # In test mode we provide a server-signed challenge token so automated/UI test flow can verify HMAC integrity
    sample_payment_id = f"gwy_pay_{secrets.token_hex(8)}"
    response = {
        "test_mode": True,
        "provider": payload.provider,
        "order_id": order.id,
        "order_number": order.order_number,
        "gateway_order_id": gateway_order_id,
        "amount": charge_amount,
        "currency": cur,
        "message": "Test-mode payment session initialized.",
    }
    if not settings.IS_PRODUCTION:
        response["test_payment_id"] = sample_payment_id
        response["test_signature"] = sign_payment_payload(f"{gateway_order_id}|{sample_payment_id}")
    return response


@router.post("/verify")
def verify_payment(
    payload: PaymentVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    is_owner = (
        order.user_id == current_user.uid
        or (order.customer_email or "").lower() == current_user.email.lower()
    )
    if current_user.role != "admin" and not is_owner:
        raise HTTPException(status_code=403, detail="Access denied")

    tx = (
        db.query(PaymentTransaction)
        .filter(
            PaymentTransaction.order_id == order.id,
            PaymentTransaction.gateway_order_id == payload.gateway_order_id,
        )
        .first()
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Payment session not found")

    if order.payment_status == "paid":
        return {"verified": True, "order_number": order.order_number, "payment_status": "paid", "order_status": order.order_status}

    if payload.outcome.lower() == "failed":
        tx.status = "failed"
        tx.gateway_payment_id = payload.gateway_payment_id
        order.payment_status = "failed"
        order.updated_at = datetime.now(timezone.utc)
        db.commit()
        return {"verified": False, "order_number": order.order_number, "payment_status": "failed", "order_status": order.order_status}

    expected_sig = sign_payment_payload(f"{payload.gateway_order_id}|{payload.gateway_payment_id}")
    if not hmac.compare_digest(expected_sig, payload.signature.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payment signature. Verification refused.",
        )

    tx.gateway_payment_id = payload.gateway_payment_id
    tx.signature_verified = True
    tx.status = "paid"

    order.payment_status = "paid"
    order.order_status = "confirmed"
    order.stock_reserved_until = None
    order.updated_at = datetime.now(timezone.utc)
    db.commit()

    return {
        "verified": True,
        "order_number": order.order_number,
        "payment_status": order.payment_status,
        "order_status": order.order_status,
    }


def process_webhook_payload(raw_body: bytes, x_webhook_signature: Optional[str], db: Session) -> dict:
    expected = hmac.new(_gateway_secret(), raw_body, hashlib.sha256).hexdigest()
    if not x_webhook_signature or not hmac.compare_digest(expected, x_webhook_signature.strip()):
        raise HTTPException(status_code=401, detail="Invalid webhook signature.")

    try:
        data = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON payload.")

    event_id = str(data.get("event_id") or "").strip()
    event_type = str(data.get("event_type") or "").strip()
    gateway_order_id = str(data.get("gateway_order_id") or "").strip()
    gateway_payment_id = str(data.get("gateway_payment_id") or "").strip()

    if not event_id or not event_type:
        raise HTTPException(status_code=400, detail="Webhook event_id and event_type are required.")

    # Idempotency guard for webhook retries
    if db.query(WebhookEvent).filter(WebhookEvent.event_id == event_id).first():
        return {"status": "duplicate_ignored", "event_id": event_id}

    tx = (
        db.query(PaymentTransaction)
        .filter(PaymentTransaction.gateway_order_id == gateway_order_id)
        .first()
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Unknown gateway_order_id.")

    order = db.query(Order).filter(Order.id == tx.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found for webhook.")

    if event_type == "payment.captured" and order.payment_status != "paid":
        if order.order_status == "cancelled":
            items = json.loads(order.items) if isinstance(order.items, str) else (order.items or [])
            for item in items:
                pid = item.get("product", {}).get("id") or item.get("product_id")
                qty = int(item.get("quantity") or 0)
                if pid and qty > 0:
                    db.query(Product).filter(Product.id == pid, Product.stock_count >= qty).update(
                        {Product.stock_count: Product.stock_count - qty},
                        synchronize_session=False,
                    )
        tx.gateway_payment_id = gateway_payment_id or tx.gateway_payment_id
        tx.signature_verified = True
        tx.status = "paid"
        order.payment_status = "paid"
        order.order_status = "confirmed"
        order.stock_reserved_until = None
        order.updated_at = datetime.now(timezone.utc)
    elif event_type == "payment.failed" and order.payment_status != "paid":
        tx.status = "failed"
        order.payment_status = "failed"
        order.updated_at = datetime.now(timezone.utc)

    db.add(
        WebhookEvent(
            event_id=event_id,
            provider=tx.provider,
            event_type=event_type,
            payload=raw_body.decode("utf-8"),
        )
    )
    db.commit()
    return {"status": "processed", "event_id": event_id, "order_number": order.order_number}


@router.post("/webhook")
async def payment_webhook(
    request: Request,
    x_webhook_signature: Optional[str] = Header(None, alias="X-Webhook-Signature"),
    db: Session = Depends(get_db),
):
    """
    Signed, idempotent payment webhook endpoint.
    Confirms orders asynchronously even if the customer closed their browser after payment.
    """
    raw_body = await request.body()
    return process_webhook_payload(raw_body, x_webhook_signature, db)
