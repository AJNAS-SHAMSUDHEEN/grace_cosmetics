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


def ensure_schema_columns(target_engine=None) -> None:
    """Safely add newly introduced columns on existing databases without dropping data."""
    eng = target_engine or engine
    migrations = [
        ("orders", "tax_amount", "FLOAT DEFAULT 0.0"),
        ("orders", "currency_code", "VARCHAR DEFAULT 'USD'"),
        ("orders", "exchange_rate", "FLOAT DEFAULT 1.0"),
        ("orders", "idempotency_key", "VARCHAR"),
        ("orders", "courier_name", "VARCHAR"),
        ("orders", "tracking_number", "VARCHAR"),
        ("orders", "tracking_url", "VARCHAR"),
        ("orders", "refund_status", "VARCHAR"),
        ("orders", "refund_amount", "FLOAT DEFAULT 0.0"),
        ("orders", "stock_reserved_until", "DATETIME"),
        ("coupons", "expires_at", "DATETIME"),
        ("coupons", "usage_limit", "INTEGER"),
        ("coupons", "used_count", "INTEGER DEFAULT 0"),
        ("products", "variants", "TEXT DEFAULT '[]'"),
        ("products", "brand", "VARCHAR DEFAULT ''"),
        ("products", "product_details", "TEXT DEFAULT ''"),
    ]
    from sqlalchemy import inspect

    inspector = inspect(eng)
    existing_tables = set(inspector.get_table_names())
    with eng.begin() as conn:
        for table_name, col_name, col_sql in migrations:
            if table_name not in existing_tables:
                continue
            existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_sql}"))

