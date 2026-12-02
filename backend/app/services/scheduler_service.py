import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.services.alert_service import AlertService
from app.database import get_database

logger = logging.getLogger("ai_usage.scheduler")

class SchedulerService:
    scheduler: AsyncIOScheduler = None

    @classmethod
    def start(cls):
        if cls.scheduler is None:
            cls.scheduler = AsyncIOScheduler()
            # Register periodic evaluation of budgets & alerts
            cls.scheduler.add_job(
                cls.run_budget_evaluations,
                'interval',
                minutes=30,
                id='budget_monitor_job'
            )
            cls.scheduler.start()
            logger.info("APScheduler background service initialized.")

    @classmethod
    def shutdown(cls):
        if cls.scheduler and cls.scheduler.running:
            cls.scheduler.shutdown()
            logger.info("APScheduler stopped.")

    @classmethod
    async def run_budget_evaluations(cls):
        try:
            db = get_database()
            if db is not None:
                users = await db.users.find({}, {"_id": 1}).to_list(1000)
                for u in users:
                    await AlertService.evaluate_user_budgets(u["_id"])
        except Exception as e:
            logger.error(f"Error evaluating budgets in background: {e}")
