from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.services.seed import seed_database
from app.routers import auth, products, orders, coupons, analytics

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables and seed data
    print("🚀 Initializing Grace Beauty Store database...")
    Base.metadata.create_all(bind=engine)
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

# Include Routers
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(orders.router)
app.include_router(coupons.router)
app.include_router(analytics.router)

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
