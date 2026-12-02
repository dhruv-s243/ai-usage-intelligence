import logging
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING, IndexModel
from app.config import settings

logger = logging.getLogger("ai_usage.database")

class Database:
    client: AsyncIOMotorClient = None
    db: AsyncIOMotorDatabase = None

db_instance = Database()

async def connect_to_mongo():
    logger.info(f"Connecting to MongoDB at {settings.MONGODB_URL}")
    db_instance.client = AsyncIOMotorClient(settings.MONGODB_URL)
    db_instance.db = db_instance.client[settings.DATABASE_NAME]
    logger.info(f"Connected to MongoDB database: {settings.DATABASE_NAME}")
    await create_indexes()

async def close_mongo_connection():
    if db_instance.client:
        logger.info("Closing MongoDB connection")
        db_instance.client.close()

def get_database() -> AsyncIOMotorDatabase:
    return db_instance.db

async def create_indexes():
    """Create essential compound and unique indexes across all collections."""
    db = db_instance.db
    try:
        # Users indexes
        await db.users.create_index("email", unique=True)
        await db.users.create_index("username", unique=True)
        
        # AI Providers indexes
        await db.ai_providers.create_index("slug", unique=True)
        await db.ai_providers.create_index([("is_active", ASCENDING), ("provider_type", ASCENDING)])
        
        # AI Models indexes
        await db.ai_models.create_index([("provider_id", ASCENDING), ("model_id", ASCENDING)], unique=True)
        
        # Pricing History indexes
        await db.pricing_history.create_index([("model_id", ASCENDING), ("effective_from", DESCENDING)])
        
        # Usage Records indexes (High-throughput query optimization)
        await db.usage_records.create_index([("user_id", ASCENDING), ("timestamp", DESCENDING)])
        await db.usage_records.create_index([("provider_id", ASCENDING), ("timestamp", DESCENDING)])
        await db.usage_records.create_index([("project_id", ASCENDING), ("timestamp", DESCENDING)])
        await db.usage_records.create_index([("session_id", ASCENDING), ("timestamp", DESCENDING)])
        await db.usage_records.create_index("raw_payload_hash", unique=True, sparse=True)
        
        # AI Sessions indexes
        await db.ai_sessions.create_index([("user_id", ASCENDING), ("start_time", DESCENDING)])
        await db.ai_sessions.create_index([("provider_id", ASCENDING), ("project_id", ASCENDING)])
        
        # Projects indexes
        await db.projects.create_index([("user_id", ASCENDING), ("name", ASCENDING)], unique=True)
        
        # Budgets indexes
        await db.budgets.create_index([("user_id", ASCENDING), ("period", ASCENDING), ("is_active", ASCENDING)])
        
        # Alerts indexes
        await db.alerts.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        await db.alerts.create_index([("status", ASCENDING), ("severity", ASCENDING)])
        
        # Integrations & Import History indexes
        await db.integrations.create_index([("user_id", ASCENDING), ("provider_id", ASCENDING)], unique=True)
        await db.import_history.create_index([("user_id", ASCENDING), ("imported_at", DESCENDING)])
        
        logger.info("Successfully ensured all MongoDB indexes.")
    except Exception as e:
        logger.warning(f"Index creation note: {e}")
