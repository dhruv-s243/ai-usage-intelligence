from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, Query
from app.auth.dependencies import get_current_user
from app.services.comparison_engine import ComparisonEngine

router = APIRouter(prefix="/api/comparison", tags=["AI Comparison"])

@router.get("")
async def get_provider_comparison(
    providers: Optional[str] = Query(None, description="Comma-separated provider slugs"),
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: dict = Depends(get_current_user)
):
    provider_list = [p.strip() for p in providers.split(",")] if providers else None
    return await ComparisonEngine.compare_providers(
        user_id=current_user["_id"],
        provider_slugs=provider_list,
        start_date=start_date,
        end_date=end_date
    )
