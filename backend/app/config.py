"""Application configuration loaded from environment variables."""

import os


def _default_database_url() -> str:
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/pfel.db"
    return "sqlite:///./pfel.db"


DATABASE_URL: str = os.getenv("DATABASE_URL", _default_database_url())
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

SECRET_KEY: str = os.getenv("SECRET_KEY", "pfel-dev-secret-key-change-in-production")
ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))
