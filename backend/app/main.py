"""FastAPI application entrypoint."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.database import Base, SessionLocal, engine
from backend.app.routers import (
    admin_router,
    assignments_router,
    auth_router,
    courses_router,
    discussions_router,
    progress_router,
)
from backend.app.seed import seed_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Create database tables and seed initial demo records on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="PFEL e-Learning Platform API",
    version="1.0.0",
    description="Role-based e-Learning REST API (M2 IAA PFEL)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(courses_router.router)
app.include_router(progress_router.router)
app.include_router(assignments_router.router)
app.include_router(discussions_router.router)
app.include_router(admin_router.router)


@app.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "pfel-api"}
