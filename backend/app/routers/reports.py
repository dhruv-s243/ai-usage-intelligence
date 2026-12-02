from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response, HTTPException
from fastapi.responses import StreamingResponse
import io
from app.auth.dependencies import get_current_user
from app.services.report_generator import ReportGenerator
from app.services.analytics_engine import AnalyticsEngine

router = APIRouter(prefix="/api/reports", tags=["Reports & Exports"])

@router.get("/monthly")
async def get_monthly_report(
    year: int = Query(default_factory=lambda: datetime.utcnow().year),
    month: int = Query(default_factory=lambda: datetime.utcnow().month),
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
        
    summary = await AnalyticsEngine.get_dashboard_summary(current_user["_id"])
    daily = await AnalyticsEngine.get_usage_timeline(current_user["_id"], "day", start_date, end_date)
    providers = await AnalyticsEngine.get_breakdown(current_user["_id"], "provider", start_date, end_date)
    models = await AnalyticsEngine.get_breakdown(current_user["_id"], "model", start_date, end_date)
    projects = await AnalyticsEngine.get_breakdown(current_user["_id"], "project", start_date, end_date)
    
    return {
        "report_period": f"{year}-{month:02d}",
        "summary": summary,
        "daily_breakdown": daily,
        "providers_breakdown": providers,
        "models_breakdown": models,
        "projects_breakdown": projects
    }

@router.get("/export")
async def export_report(
    format: str = Query("csv", pattern="^(csv|excel|pdf)$"),
    days: int = Query(30, ge=1, le=365),
    current_user: dict = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    user_id = current_user["_id"]
    
    if format == "csv":
        csv_str = await ReportGenerator.generate_csv_report(user_id, start_date=start_date)
        return Response(
            content=csv_str,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=ai_usage_report_{datetime.utcnow().strftime('%Y%m%d')}.csv"}
        )
    elif format == "excel":
        excel_bytes = await ReportGenerator.generate_excel_report(user_id, start_date=start_date)
        return Response(
            content=excel_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=ai_usage_report_{datetime.utcnow().strftime('%Y%m%d')}.xlsx"}
        )
    elif format == "pdf":
        pdf_bytes = await ReportGenerator.generate_pdf_report(user_id, start_date=start_date)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=ai_usage_report_{datetime.utcnow().strftime('%Y%m%d')}.pdf"}
        )
