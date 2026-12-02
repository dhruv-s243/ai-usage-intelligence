from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query
from app.auth.dependencies import get_current_user
from app.services.analytics_engine import AnalyticsEngine

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/summary")
async def get_summary(current_user: dict = Depends(get_current_user)):
    summary = await AnalyticsEngine.get_dashboard_summary(current_user["_id"])
    return summary

@router.get("/usage-chart")
async def get_usage_chart(
    group_by: str = Query("day", pattern="^(day|week|month|hour)$"),
    days: int = Query(30, ge=1, le=365),
    provider_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    chart_data = await AnalyticsEngine.get_usage_timeline(
        user_id=current_user["_id"],
        group_by=group_by,
        start_date=start_date,
        provider_id=provider_id
    )
    return chart_data

@router.get("/cost-chart")
async def get_cost_chart(
    days: int = Query(30, ge=1, le=365),
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    breakdown = await AnalyticsEngine.get_breakdown(
        user_id=current_user["_id"],
        dimension="provider",
        start_date=start_date
    )
    return breakdown
