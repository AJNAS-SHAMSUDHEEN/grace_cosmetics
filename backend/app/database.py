from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

FALLBACK_SQLITE_URL = "sqlite:///./grace_cosmetics.db"

def _build_engine(url: str):
    normalized = url
    if normalized.startswith("postgres://"):
        normalized = normalized.replace("postgres://", "postgresql+psycopg2://", 1)
    elif normalized.startswith("postgresql://"):
        normalized = normalized.replace("postgresql://", "postgresql+psycopg2://", 1)

    if normalized.startswith("sqlite"):
        return create_engine(
            normalized,
            connect_args={"check_same_thread": False},
            echo=False,
        )

    return create_engine(
        normalized,
        connect_args={"connect_timeout": 4},
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=10,
        echo=False,
    )

engine = _build_engine(settings.DATABASE_URL)

# If remote PostgreSQL (e.g. IPv6-only Supabase direct host on an IPv4 network) is unreachable,
# fall back gracefully to local SQLite so the API remains operational.
if not settings.DATABASE_URL.startswith("sqlite"):
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        print(
            "⚠️  Remote PostgreSQL unavailable "
            f"({type(exc).__name__}). Using local SQLite fallback ({FALLBACK_SQLITE_URL}). "
            "If using Supabase on an IPv4 network, switch DATABASE_URL to the Session Pooler URI."
        )
        engine = _build_engine(FALLBACK_SQLITE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
