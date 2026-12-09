import json
import os
from dotenv import load_dotenv

load_dotenv()

_DEFAULT_DEV_SECRET = "grace-beauty-super-secure-jwt-secret-key-2026-korean-cosmetics"


class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "Grace Beauty Store API")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    IS_PRODUCTION: bool = APP_ENV.lower() == "production"
    DEBUG: bool = os.getenv("DEBUG", "false" if IS_PRODUCTION else "true").lower() == "true"
    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", 8000))

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./grace_cosmetics.db")

    # JWT Authentication
    SECRET_KEY: str = os.getenv("SECRET_KEY", _DEFAULT_DEV_SECRET)
    if IS_PRODUCTION and (not os.getenv("SECRET_KEY") or SECRET_KEY == _DEFAULT_DEV_SECRET or len(SECRET_KEY) < 32):
        raise RuntimeError(
            "Production startup blocked: a strong SECRET_KEY (>= 32 chars) must be set in environment variables."
        )
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 1440))

    # OTP & Password Reset Policies
    OTP_EXPIRY_MINUTES: int = int(os.getenv("OTP_EXPIRY_MINUTES", 5))
    OTP_MAX_ATTEMPTS: int = int(os.getenv("OTP_MAX_ATTEMPTS", 5))
    OTP_RESEND_COOLDOWN_SECONDS: int = int(os.getenv("OTP_RESEND_COOLDOWN_SECONDS", 60))
    RESET_TOKEN_EXPIRY_MINUTES: int = int(os.getenv("RESET_TOKEN_EXPIRY_MINUTES", 15))

    # Optional initial admin override from env
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")

    # CORS - never allow wildcard "*" with allow_credentials=True
    raw_cors = os.getenv(
        "CORS_ORIGINS",
        '["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://127.0.0.1:3000"]',
    )
    try:
        parsed = json.loads(raw_cors)
        CORS_ORIGINS: list[str] = [o for o in parsed if isinstance(o, str) and o != "*"]
    except Exception:
        CORS_ORIGINS: list[str] = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]


settings = Settings()
