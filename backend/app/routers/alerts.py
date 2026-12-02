import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from app.auth.dependencies import get_current_user
from app.models.alert import AlertCreate, AlertResponse, AlertStatus
from app.models.budget import BudgetCreate, BudgetUpdate, BudgetResponse
from app.services.alert_service import AlertService
from app.database import get_database

router = APIRouter(prefix="", tags=["Alerts & Budgets"])

@router.get("/api/alerts", response_model=List[AlertResponse])
async def list_alerts(
    status_filter: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Evaluate budgets on-demand so alerts are always fresh
    await AlertService.evaluate_user_budgets(current_user["_id"])
    
    db = get_database()
    query = {"user_id": current_user["_id"]}
    if status_filter:
        query["status"] = status_filter
        
    cursor = db.alerts.find(query).sort("created_at", -1).limit(100)
    alerts = await cursor.to_list(100)
    
    return [
        AlertResponse(
            id=a["_id"],
            user_id=a["user_id"],
            title=a["title"],
            message=a["message"],
            severity=a["severity"],
            alert_type=a.get("alert_type", "BUDGET_THRESHOLD"),
            source=a.get("source"),
            metadata=a.get("metadata"),
            status=a["status"],
            created_at=a["created_at"],
            read_at=a.get("read_at")
        ) for a in alerts
    ]

@router.put("/api/alerts/{alert_id}/read")
async def mark_alert_read(alert_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    result = await db.alerts.update_one(
        {"_id": alert_id, "user_id": current_user["_id"]},
        {"$set": {"status": AlertStatus.READ.value, "read_at": datetime.utcnow()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert marked as read"}

@router.delete("/api/alerts/{alert_id}")
async def dismiss_alert(alert_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    await db.alerts.delete_one({"_id": alert_id, "user_id": current_user["_id"]})
    return {"message": "Alert dismissed"}

# Budgets endpoints
@router.get("/api/budgets", response_model=List[BudgetResponse])
async def list_budgets(current_user: dict = Depends(get_current_user)):
    db = get_database()
    budgets = await db.budgets.find({"user_id": current_user["_id"]}).to_list(100)
    
    results = []
    for b in budgets:
        # Calculate current spending
        b_id = b["_id"]
        period = b.get("period", "MONTHLY")
        now = datetime.utcnow()
        if period == "DAILY":
            start_window = now.replace(hour=0, minute=0, second=0, microsecond=0)
        else:
            start_window = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            
        pipeline = [
            {"$match": {"user_id": current_user["_id"], "timestamp": {"$gte": start_window}}},
            {"$group": {"_id": None, "cost": {"$sum": "$calculated_cost"}, "tokens": {"$sum": "$total_tokens"}}}
        ]
        agg = await db.usage_records.aggregate(pipeline).to_list(1)
        spent = agg[0]["cost"] if agg else 0.0
        tokens = agg[0]["tokens"] if agg else 0
        
        limit_usd = b.get("spending_limit_usd", 1.0) or 1.0
        pct = (spent / limit_usd * 100) if limit_usd > 0 else 0.0
        status_str = "EXCEEDED" if pct >= 100 else ("WARNING" if pct >= b.get("threshold_percent", 80) else "OK")
        
        results.append(BudgetResponse(
            id=b_id,
            user_id=b["user_id"],
            name=b["name"],
            scope=b.get("scope", "GLOBAL"),
            target_id=b.get("target_id"),
            period=period,
            spending_limit_usd=b.get("spending_limit_usd"),
            token_limit=b.get("token_limit"),
            threshold_percent=b.get("threshold_percent", 80),
            notify_email=b.get("notify_email", False),
            notify_in_app=b.get("notify_in_app", True),
            is_active=b.get("is_active", True),
            current_spending_usd=round(spent, 4),
            current_tokens=tokens,
            percent_consumed=round(pct, 1),
            status=status_str,
            created_at=b.get("created_at", datetime.utcnow())
        ))
    return results

@router.post("/api/budgets", response_model=BudgetResponse)
async def create_budget(budget_in: BudgetCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    b_id = str(uuid.uuid4())
    now = datetime.utcnow()
    doc = {
        "_id": b_id,
        "user_id": current_user["_id"],
        "name": budget_in.name,
        "scope": budget_in.scope.value,
        "target_id": budget_in.target_id,
        "period": budget_in.period.value,
        "spending_limit_usd": budget_in.spending_limit_usd,
        "token_limit": budget_in.token_limit,
        "threshold_percent": budget_in.threshold_percent,
        "notify_email": budget_in.notify_email,
        "notify_in_app": budget_in.notify_in_app,
        "is_active": budget_in.is_active,
        "created_at": now
    }
    await db.budgets.insert_one(doc)
    return BudgetResponse(
        id=b_id,
        user_id=current_user["_id"],
        name=doc["name"],
        scope=doc["scope"],
        target_id=doc["target_id"],
        period=doc["period"],
        spending_limit_usd=doc["spending_limit_usd"],
        token_limit=doc["token_limit"],
        threshold_percent=doc["threshold_percent"],
        notify_email=doc["notify_email"],
        notify_in_app=doc["notify_in_app"],
        is_active=doc["is_active"],
        current_spending_usd=0.0,
        current_tokens=0,
        percent_consumed=0.0,
        status="OK",
        created_at=now
    )

@router.delete("/api/budgets/{budget_id}")
async def delete_budget(budget_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    await db.budgets.delete_one({"_id": budget_id, "user_id": current_user["_id"]})
    return {"message": "Budget deleted"}
