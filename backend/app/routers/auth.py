from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models.user import Address, OTPCode, PasswordResetToken, RevokedToken, User
from app.schemas.user import (
    AddressCreate,
    AddressResponse,
    AddressUpdate,
    ForgotPasswordRequest,
    OTPRequest,
    OTPVerify,
    ProfileUpdate,
    ResetPasswordRequest,
    ChangePasswordRequest,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from app.services.audit import log_admin_action
from app.services.auth import (
    create_access_token,
    decode_token_jti,
    get_current_user,
    get_password_hash,
    oauth2_scheme,
    verify_password,
)
from app.services.rate_limit import rate_limit

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _hash_code(identifier: str, code: str) -> str:
    msg = f"{identifier.lower()}:{code}".encode("utf-8")
    return hmac.new(settings.SECRET_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_register", 10, 300)),
):
    clean_email = user_data.email.strip().lower()
    existing_email = db.query(User).filter(User.email == clean_email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists",
        )

    if user_data.phone:
        existing_phone = db.query(User).filter(User.phone == user_data.phone).first()
        if existing_phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this phone number already exists",
            )

    uid = f"user-{uuid.uuid4().hex[:10]}"
    # Security: Public registration ALWAYS assigns customer role; never trust email substrings.
    new_user = User(
        uid=uid,
        email=clean_email,
        hashed_password=get_password_hash(user_data.password),
        display_name=user_data.display_name.strip(),
        role="customer",
        phone=user_data.phone,
        is_active=True,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(data={"sub": new_user.email, "role": new_user.role})
    return {"access_token": token, "token_type": "bearer", "user": new_user}


@router.post("/login", response_model=Token)
def login(
    credentials: UserLogin,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_login", 10, 300)),
):
    user = db.query(User).filter(User.email == credentials.email.strip().lower()).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended. Contact customer care.",
        )

    token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/token")
def login_for_swagger(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_token", 10, 300)),
):
    """OAuth2 compatible token login for interactive Swagger UI docs"""
    user = db.query(User).filter(User.email == form_data.username.strip().lower()).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is suspended")
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/logout")
def logout(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
):
    if token:
        jti = decode_token_jti(token)
        if jti and not db.query(RevokedToken).filter(RevokedToken.jti == jti).first():
            db.add(RevokedToken(jti=jti))
            db.commit()
    return {"status": "logged_out"}


@router.post("/otp/request")
def request_phone_otp(
    payload: OTPRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_otp_req", 6, 300)),
):
    now = datetime.now(timezone.utc)
    latest = (
        db.query(OTPCode)
        .filter(OTPCode.phone == payload.phone, OTPCode.used == False)
        .order_by(OTPCode.created_at.desc())
        .first()
    )
    if latest:
        elapsed = (now - _as_utc(latest.last_sent_at)).total_seconds()
        if elapsed < settings.OTP_RESEND_COOLDOWN_SECONDS:
            wait = max(1, int(settings.OTP_RESEND_COOLDOWN_SECONDS - elapsed))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Please wait {wait} seconds before requesting another OTP.",
                headers={"Retry-After": str(wait)},
            )
        # Invalidate previous unused OTPs for this phone
        latest.used = True

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    record = OTPCode(
        phone=payload.phone,
        code_hash=_hash_code(payload.phone, otp_code),
        attempts=0,
        max_attempts=settings.OTP_MAX_ATTEMPTS,
        expires_at=now + timedelta(minutes=settings.OTP_EXPIRY_MINUTES),
        last_sent_at=now,
        used=False,
    )
    db.add(record)
    db.commit()

    response = {
        "sent": True,
        "phone": payload.phone,
        "expires_in_seconds": settings.OTP_EXPIRY_MINUTES * 60,
        "resend_cooldown_seconds": settings.OTP_RESEND_COOLDOWN_SECONDS,
        "message": "OTP sent to your phone number.",
    }
    if not settings.IS_PRODUCTION:
        response["dev_otp_preview"] = otp_code
    return response


@router.post("/otp/verify", response_model=Token)
def verify_phone_otp(
    payload: OTPVerify,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_otp_verify", 15, 300)),
):
    now = datetime.now(timezone.utc)
    record = (
        db.query(OTPCode)
        .filter(OTPCode.phone == payload.phone, OTPCode.used == False)
        .order_by(OTPCode.created_at.desc())
        .first()
    )
    if not record:
        raise HTTPException(status_code=400, detail="No active OTP found. Please request a new code.")

    if now > _as_utc(record.expires_at):
        record.used = True
        db.commit()
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new code.")

    if record.attempts >= record.max_attempts:
        record.used = True
        db.commit()
        raise HTTPException(status_code=429, detail="Maximum OTP attempts exceeded. Request a new code.")

    expected_hash = _hash_code(payload.phone, payload.code.strip())
    if not hmac.compare_digest(record.code_hash, expected_hash):
        record.attempts += 1
        remaining = max(0, record.max_attempts - record.attempts)
        if remaining == 0:
            record.used = True
        db.commit()
        raise HTTPException(
            status_code=401,
            detail=f"Invalid OTP code. {remaining} attempt(s) remaining.",
        )

    # Consume OTP on success
    record.used = True
    user = db.query(User).filter(User.phone == payload.phone).first()
    if not user:
        safe_digits = "".join(ch for ch in payload.phone if ch.isdigit())
        synthetic_email = f"phone_{safe_digits}@gracebeauty.local"
        user = User(
            uid=f"user-{uuid.uuid4().hex[:10]}",
            email=synthetic_email,
            hashed_password=get_password_hash(secrets.token_urlsafe(24)),
            display_name=(payload.display_name or f"Guest {safe_digits[-4:]}").strip(),
            role="customer",
            phone=payload.phone,
            is_active=True,
        )
        db.add(user)

    db.commit()
    db.refresh(user)
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is suspended.")

    token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_forgot_pw", 5, 300)),
):
    clean_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()
    preview_code: Optional[str] = None

    if user:
        now = datetime.now(timezone.utc)
        db.query(PasswordResetToken).filter(
            PasswordResetToken.email == clean_email,
            PasswordResetToken.used == False,
        ).update({"used": True})
        reset_code = f"{secrets.randbelow(900000) + 100000}"
        db.add(
            PasswordResetToken(
                email=clean_email,
                token_hash=_hash_code(clean_email, reset_code),
                attempts=0,
                max_attempts=5,
                expires_at=now + timedelta(minutes=settings.RESET_TOKEN_EXPIRY_MINUTES),
                used=False,
            )
        )
        db.commit()
        if not settings.IS_PRODUCTION:
            preview_code = reset_code

    resp = {
        "sent": True,
        "message": "If an account exists for that email, a password reset code has been issued.",
    }
    if preview_code and not settings.IS_PRODUCTION:
        resp["dev_reset_preview"] = preview_code
    return resp


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_reset_pw", 8, 300)),
):
    clean_email = payload.email.strip().lower()
    now = datetime.now(timezone.utc)
    record = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.email == clean_email, PasswordResetToken.used == False)
        .order_by(PasswordResetToken.created_at.desc())
        .first()
    )
    if not record or now > _as_utc(record.expires_at):
        if record:
            record.used = True
            db.commit()
        raise HTTPException(status_code=400, detail="Invalid or expired password reset code.")

    if record.attempts >= record.max_attempts:
        record.used = True
        db.commit()
        raise HTTPException(status_code=429, detail="Maximum reset attempts exceeded. Request a new code.")

    expected_hash = _hash_code(clean_email, payload.code.strip())
    if not hmac.compare_digest(record.token_hash, expected_hash):
        record.attempts += 1
        if record.attempts >= record.max_attempts:
            record.used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid reset code.")

    user = db.query(User).filter(User.email == clean_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")

    user.hashed_password = get_password_hash(payload.new_password)
    record.used = True
    db.commit()
    return {"status": "password_updated", "message": "Password reset successfully. You can now sign in."}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("auth_change_pw", 10, 300)),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password.",
        )
    current_user.hashed_password = get_password_hash(payload.new_password)
    if current_user.role == "admin":
        log_admin_action(
            db,
            current_user,
            action="admin_password_change",
            target_type="user",
            target_id=current_user.uid,
            details="Admin password updated in dashboard",
        )
    db.commit()
    return {"status": "password_changed", "message": "Password updated successfully."}


@router.get("/me", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=UserResponse)
def update_profile(
    updates: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if updates.display_name is not None:
        current_user.display_name = updates.display_name.strip()
    if updates.phone is not None:
        other = (
            db.query(User)
            .filter(User.phone == updates.phone, User.id != current_user.id)
            .first()
        )
        if other:
            raise HTTPException(status_code=400, detail="Phone number already linked to another account.")
        current_user.phone = updates.phone

    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/addresses", response_model=AddressResponse, status_code=status.HTTP_201_CREATED)
def add_address(
    address_in: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr_id = f"addr-{uuid.uuid4().hex[:8]}"

    if address_in.is_default or len(current_user.addresses) == 0:
        db.query(Address).filter(Address.user_id == current_user.id).update({"is_default": False})

    new_addr = Address(
        id=addr_id,
        user_id=current_user.id,
        full_name=address_in.full_name.strip(),
        phone=address_in.phone.strip(),
        street_address=address_in.street_address.strip(),
        apartment=address_in.apartment.strip() if address_in.apartment else None,
        city=address_in.city.strip(),
        state=address_in.state.strip(),
        postal_code=address_in.postal_code.strip(),
        country=address_in.country.strip(),
        is_default=True if len(current_user.addresses) == 0 else address_in.is_default,
    )
    db.add(new_addr)
    db.commit()
    db.refresh(new_addr)
    return new_addr


@router.put("/addresses/{address_id}", response_model=AddressResponse)
def update_address(
    address_id: str,
    address_in: AddressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(Address)
        .filter(Address.id == address_id, Address.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found")

    if address_in.is_default is True:
        db.query(Address).filter(Address.user_id == current_user.id).update({"is_default": False})

    for field in (
        "full_name",
        "phone",
        "street_address",
        "apartment",
        "city",
        "state",
        "postal_code",
        "country",
        "is_default",
    ):
        val = getattr(address_in, field)
        if val is not None:
            setattr(addr, field, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/addresses/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(
    address_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(Address)
        .filter(Address.id == address_id, Address.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found")

    was_default = addr.is_default
    db.delete(addr)
    db.commit()

    if was_default:
        next_addr = db.query(Address).filter(Address.user_id == current_user.id).first()
        if next_addr:
            next_addr.is_default = True
            db.commit()
    return None


@router.patch("/addresses/{address_id}/default", response_model=AddressResponse)
def set_default_address(
    address_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = (
        db.query(Address)
        .filter(Address.id == address_id, Address.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found")

    db.query(Address).filter(Address.user_id == current_user.id).update({"is_default": False})
    addr.is_default = True
    db.commit()
    db.refresh(addr)
    return addr
