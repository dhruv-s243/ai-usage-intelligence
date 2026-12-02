import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection
from app.services.scheduler_service import SchedulerService
from app.utils.seed_data import seed_initial_database

# Routers
from app.routers import (
    auth,
    dashboard,
    providers,
    analytics,
    cost,
    comparison,
    projects,
    sessions,
    imports,
    reports,
    alerts,
    pricing,
    admin
)

# Setup logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("ai_usage.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up AI Usage Intelligence backend...")
    await connect_to_mongo()
    await seed_initial_database()
    SchedulerService.start()
    yield
    logger.info("Shutting down AI Usage Intelligence backend...")
    SchedulerService.shutdown()
    await close_mongo_connection()

app = FastAPI(
    title=settings.APP_NAME,
    description="Personal AI Monitoring & Token Analytics Platform API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount REST Routers
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(providers.router)
app.include_router(analytics.router)
app.include_router(cost.router)
app.include_router(comparison.router)
app.include_router(projects.router)
app.include_router(sessions.router)
app.include_router(imports.router)
app.include_router(reports.router)
app.include_router(alerts.router)
app.include_router(pricing.router)
app.include_router(admin.router)

@app.get("/api/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "database": "connected"
    }
