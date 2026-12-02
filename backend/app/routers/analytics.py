from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, Query
from app.auth.dependencies import get_current_user
from app.services.analytics_engine import AnalyticsEngine

router = APIRouter(prefix="/api/analytics", tags=["Token Analytics"])

@router.get("/tokens")
async def get_tokens_analytics(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    provider_id: Optional[str] = None,
    model_id: Optional[str] = None,
    project_id: Optional[str] = None,
    session_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    records = await AnalyticsEngine.get_user_records(
        user_id=current_user["_id"],
        start_date=start_date,
        end_date=end_date,
        provider_id=provider_id,
        model_id=model_id,
        project_id=project_id,
        session_id=session_id
    )
    
    total_in = sum(r.get("input_tokens", 0) for r in records)
    total_out = sum(r.get("output_tokens", 0) for r in records)
    total_cached = sum(r.get("cached_input_tokens", 0) for r in records)
    total_tok = sum(r.get("total_tokens", 0) for r in records)
    total_cost = sum(r.get("calculated_cost", 0.0) for r in records)
    
    return {
        "summary": {
            "total_tokens": total_tok,
            "input_tokens": total_in,
            "output_tokens": total_out,
            "cached_input_tokens": total_cached,
            "total_cost": round(total_cost, 4),
            "record_count": len(records),
            "avg_tokens_per_request": int(total_tok / max(len(records), 1))
        },
        "records": [{**r, "id": str(r["_id"]), "_id": str(r["_id"])} for r in records[-500:]]
    }

@router.get("/daily")
async def get_daily_analytics(
    days: int = Query(30, ge=1, le=365),
    provider_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    # Subtract days
    from datetime import timedelta
    start_date = start_date - timedelta(days=days)
    
    return await AnalyticsEngine.get_usage_timeline(
        user_id=current_user["_id"],
        group_by="day",
        start_date=start_date,
        provider_id=provider_id
    )

@router.get("/monthly")
async def get_monthly_analytics(
    months: int = Query(12, ge=1, le=36),
    provider_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    from datetime import timedelta
    start_date = datetime.utcnow() - timedelta(days=months * 30)
    return await AnalyticsEngine.get_usage_timeline(
        user_id=current_user["_id"],
        group_by="month",
        start_date=start_date,
        provider_id=provider_id
    )

@router.get("/breakdown")
async def get_breakdown_analytics(
    dimension: str = Query("provider", pattern="^(provider|model|project|authenticity)$"),
    current_user: dict = Depends(get_current_user)
):
    return await AnalyticsEngine.get_breakdown(
        user_id=current_user["_id"],
        dimension=dimension
    )
