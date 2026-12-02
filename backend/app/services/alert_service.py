import uuid
from datetime import datetime, timedelta
from typing import List, Dict, Any
from app.database import get_database
from app.models.alert import AlertSeverity, AlertStatus

class AlertService:
    @classmethod
    async def evaluate_user_budgets(cls, user_id: str):
        db = get_database()
        budgets = await db.budgets.find({"user_id": user_id, "is_active": True}).to_list(100)
        now = datetime.utcnow()
        
        for b in budgets:
            period = b.get("period", "MONTHLY")
            if period == "DAILY":
                start_window = now.replace(hour=0, minute=0, second=0, microsecond=0)
            elif period == "WEEKLY":
                start_window = now - timedelta(days=now.weekday())
                start_window = start_window.replace(hour=0, minute=0, second=0, microsecond=0)
            else:  # MONTHLY
                start_window = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
                
            query = {"user_id": user_id, "timestamp": {"$gte": start_window}}
            
            # Scope filter
            scope = b.get("scope", "GLOBAL")
            target_id = b.get("target_id")
            if scope == "PROVIDER" and target_id:
                query["provider_id"] = target_id
            elif scope == "PROJECT" and target_id:
                query["project_id"] = target_id
                
            # Aggregate current spending and tokens
            pipeline = [
                {"$match": query},
                {"$group": {
                    "_id": None,
                    "total_cost": {"$sum": "$calculated_cost"},
                    "total_tokens": {"$sum": "$total_tokens"}
                }}
            ]
            agg = await db.usage_records.aggregate(pipeline).to_list(1)
            spent = float(agg[0]["total_cost"]) if agg else 0.0
            tokens = int(agg[0]["total_tokens"]) if agg else 0
            
            spending_limit = b.get("spending_limit_usd")
            token_limit = b.get("token_limit")
            threshold_pct = b.get("threshold_percent", 80)
            
            pct_spent = (spent / spending_limit * 100) if spending_limit and spending_limit > 0 else 0.0
            pct_tokens = (tokens / token_limit * 100) if token_limit and token_limit > 0 else 0.0
            max_pct = max(pct_spent, pct_tokens)
            
            # Check thresholds
            if max_pct >= 100.0:
                await cls._create_alert_if_not_recent(
                    user_id=user_id,
                    budget_id=b["_id"],
                    title=f"Critical: Budget Exceeded for {b['name']}",
                    message=f"Usage reached {max_pct:.1f}% of limit. Current spend: ${spent:.2f}, Tokens: {tokens:,}",
                    severity=AlertSeverity.CRITICAL,
                    alert_type="BUDGET_EXCEEDED"
                )
            elif max_pct >= threshold_pct:
                await cls._create_alert_if_not_recent(
                    user_id=user_id,
                    budget_id=b["_id"],
                    title=f"Warning: {b['name']} reached {threshold_pct}% threshold",
                    message=f"Usage is currently at {max_pct:.1f}%. Spend: ${spent:.2f}, Tokens: {tokens:,}",
                    severity=AlertSeverity.WARNING,
                    alert_type="BUDGET_THRESHOLD"
                )

    @classmethod
    async def _create_alert_if_not_recent(
        cls,
        user_id: str,
        budget_id: str,
        title: str,
        message: str,
        severity: AlertSeverity,
        alert_type: str
    ):
        db = get_database()
        recent_cutoff = datetime.utcnow() - timedelta(hours=12)
        existing = await db.alerts.find_one({
            "user_id": user_id,
            "metadata.budget_id": budget_id,
            "alert_type": alert_type,
            "created_at": {"$gte": recent_cutoff}
        })
        if not existing:
            alert_doc = {
                "_id": str(uuid.uuid4()),
                "user_id": user_id,
                "title": title,
                "message": message,
                "severity": severity.value,
                "alert_type": alert_type,
                "status": AlertStatus.UNREAD.value,
                "source": "Budget Monitor",
                "metadata": {"budget_id": budget_id},
                "created_at": datetime.utcnow()
            }
            await db.alerts.insert_one(alert_doc)
