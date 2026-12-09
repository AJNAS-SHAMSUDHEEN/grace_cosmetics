from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import engine, Base, SessionLocal, ensure_schema_columns
from app.services.seed import seed_database
from app.models import cart as cart_model  # noqa: F401 - register cart_items metadata
from app.models import payment as payment_model  # noqa: F401 - register payment tables
from app.models import operations as ops_model  # noqa: F401 - register returns/audit/banners/notifications
from app.routers import auth, products, orders, coupons, analytics, cart, payments, admin_ops

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables, apply non-destructive column migrations, and seed data
    print("🚀 Initializing Grace Beauty Store database...")
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns(engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    print("👋 Shutting down Grace Beauty Store backend...")

app = FastAPI(
    title=settings.APP_NAME,
    description="High-performance async REST API backend for Grace Beauty Store (G.B.S). Powering product catalog, customer authentication, checkout orders, and administrator operations.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS Middleware for React Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    return response

# Include Routers
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(orders.router)
app.include_router(coupons.router)
app.include_router(analytics.router)
app.include_router(cart.router)
app.include_router(payments.router)
app.include_router(admin_ops.router)

@app.get("/", tags=["Health"])
def root():
    return {
        "status": "online",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "docs": "/docs",
        "message": "Welcome to Grace Beauty Store API. 100% Original K-Beauty Formulations."
    }

@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "healthy", "database": "connected"}
