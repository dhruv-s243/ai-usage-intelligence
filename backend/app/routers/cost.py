from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, Query
from app.auth.dependencies import get_current_user
from app.services.analytics_engine import AnalyticsEngine
from app.services.cost_calculator import CostCalculator
from app.database import get_database

router = APIRouter(prefix="/api/cost", tags=["Cost Intelligence"])

@router.get("/summary")
async def get_cost_summary(
    days: int = Query(30, ge=1, le=365),
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    records = await AnalyticsEngine.get_user_records(current_user["_id"], start_date=start_date)
    
    total_cost = sum(r.get("calculated_cost", 0.0) for r in records)
    billed_cost = sum(r.get("billed_cost", 0.0) or 0.0 for r in records)
    
    # Calculate daily average
    daily_avg = total_cost / max(days, 1)
    projected_monthly = daily_avg * 30.0
    
    return {
        "period_days": days,
        "total_estimated_cost": round(total_cost, 4),
        "total_actual_billed": round(billed_cost, 4),
        "daily_average_cost": round(daily_avg, 4),
        "projected_monthly_cost": round(projected_monthly, 4),
        "total_requests": len(records)
    }

@router.get("/provider")
async def get_cost_by_provider(
    days: int = Query(30, ge=1, le=365),
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    return await AnalyticsEngine.get_breakdown(
        user_id=current_user["_id"],
        dimension="provider",
        start_date=start_date
    )

@router.get("/model")
async def get_cost_by_model(
    days: int = Query(30, ge=1, le=365),
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    return await AnalyticsEngine.get_breakdown(
        user_id=current_user["_id"],
        dimension="model",
        start_date=start_date
    )

@router.post("/estimate")
async def estimate_cost(
    model_id: str,
    input_tokens: int,
    output_tokens: int,
    cached_input_tokens: int = 0,
    cache_creation_tokens: int = 0
):
    cost = await CostCalculator.calculate_cost(
        model_id=model_id,
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        cached_input_tokens=cached_input_tokens,
        cache_creation_tokens=cache_creation_tokens
    )
    pricing = await CostCalculator.get_model_pricing(model_id)
    return {
        "model_id": model_id,
        "estimated_cost_usd": cost,
        "pricing_applied": pricing
    }
