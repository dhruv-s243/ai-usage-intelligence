import asyncio
import os
import sys

# Add backend to path
sys.path.insert(0, os.path.abspath("backend"))

from app.database import connect_to_mongo, close_mongo_connection
from app.utils.seed_data import seed_initial_database

async def main():
    print("Seeding AI Usage Intelligence database...")
    await connect_to_mongo()
    await seed_initial_database()
    await close_mongo_connection()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    asyncio.run(main())
