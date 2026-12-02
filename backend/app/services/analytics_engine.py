import pandas as pd
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from app.database import get_database

class AnalyticsEngine:
    @staticmethod
    async def get_user_records(
        user_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        provider_id: Optional[str] = None,
        model_id: Optional[str] = None,
        project_id: Optional[str] = None,
        session_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        db = get_database()
        query = {"user_id": user_id}
        
        if start_date or end_date:
            date_filter = {}
            if start_date:
                date_filter["$gte"] = start_date
            if end_date:
                date_filter["$lte"] = end_date
            query["timestamp"] = date_filter
            
        if provider_id:
            query["provider_id"] = provider_id
        if model_id:
            query["model_id"] = model_id
        if project_id:
            query["project_id"] = project_id
        if session_id:
            query["session_id"] = session_id
            
        cursor = db.usage_records.find(query).sort("timestamp", 1)
        records = await cursor.to_list(length=100000)
        return records

    @classmethod
    async def get_dashboard_summary(cls, user_id: str) -> Dict[str, Any]:
        db = get_database()
        records = await cls.get_user_records(user_id)
        
        # Fetch provider metadata for friendly names
        providers = await db.ai_providers.find({}).to_list(100)
        provider_names = {p["_id"]: p["name"] for p in providers}
        
        # Connected tools count
        connected_providers = await db.ai_providers.count_documents({"is_active": True})
        
        if not records:
            return {
                "total_tools_connected": connected_providers,
                "total_input_tokens": 0,
                "total_output_tokens": 0,
                "total_cached_tokens": 0,
                "total_tokens": 0,
                "total_estimated_spending": 0.0,
                "daily_usage_tokens": 0,
                "weekly_usage_tokens": 0,
                "monthly_usage_tokens": 0,
                "most_used_assistant": "N/A",
                "most_used_model": "N/A",
                "average_tokens_per_session": 0,
                "total_ai_sessions": 0,
                "total_requests": 0
            }
            
        df = pd.DataFrame(records)
        df["timestamp"] = pd.to_datetime(df["timestamp"])
        
        now = datetime.utcnow()
        one_day_ago = now - timedelta(days=1)
        one_week_ago = now - timedelta(days=7)
        one_month_ago = now - timedelta(days=30)
        
        total_in = int(df["input_tokens"].sum())
        total_out = int(df["output_tokens"].sum())
        total_cached = int(df["cached_input_tokens"].sum() + df.get("cache_creation_tokens", 0).sum())
        total_tok = int(df["total_tokens"].sum())
        total_cost = round(float(df["calculated_cost"].sum()), 4)
        
        daily_tokens = int(df[df["timestamp"] >= one_day_ago]["total_tokens"].sum())
        weekly_tokens = int(df[df["timestamp"] >= one_week_ago]["total_tokens"].sum())
        monthly_tokens = int(df[df["timestamp"] >= one_month_ago]["total_tokens"].sum())
        
        # Most used assistant & model
        most_used_provider_id = df["provider_id"].mode()[0] if not df["provider_id"].empty else "N/A"
        most_used_assistant = provider_names.get(most_used_provider_id, most_used_provider_id)
        most_used_model = df["model_id"].mode()[0] if not df["model_id"].empty else "N/A"
        
        # Sessions
        sessions_count = await db.ai_sessions.count_documents({"user_id": user_id})
        sessions_with_tokens = df[df["session_id"].notna()]
        if not sessions_with_tokens.empty:
            avg_tokens_session = int(sessions_with_tokens.groupby("session_id")["total_tokens"].sum().mean())
        else:
            avg_tokens_session = int(total_tok / max(sessions_count, 1)) if sessions_count > 0 else 0
            
        return {
            "total_tools_connected": connected_providers,
            "total_input_tokens": total_in,
            "total_output_tokens": total_out,
            "total_cached_tokens": total_cached,
            "total_tokens": total_tok,
            "total_estimated_spending": total_cost,
            "daily_usage_tokens": daily_tokens,
            "weekly_usage_tokens": weekly_tokens,
            "monthly_usage_tokens": monthly_tokens,
            "most_used_assistant": most_used_assistant,
            "most_used_model": most_used_model,
            "average_tokens_per_session": avg_tokens_session,
            "total_ai_sessions": sessions_count,
            "total_requests": len(df)
        }

    @classmethod
    async def get_usage_timeline(
        cls,
        user_id: str,
        group_by: str = "day",  # day, week, month, hour
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        provider_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        records = await cls.get_user_records(user_id, start_date, end_date, provider_id=provider_id)
        if not records:
            return []
            
        df = pd.DataFrame(records)
        df["timestamp"] = pd.to_datetime(df["timestamp"])
        
        if group_by == "hour":
            df["period"] = df["timestamp"].dt.strftime("%Y-%m-%d %H:00")
        elif group_by == "week":
            df["period"] = df["timestamp"].dt.to_period("W").apply(lambda r: r.start_time.strftime("%Y-%m-%d"))
        elif group_by == "month":
            df["period"] = df["timestamp"].dt.strftime("%Y-%m")
        else:
            df["period"] = df["timestamp"].dt.strftime("%Y-%m-%d")
            
        grouped = df.groupby("period").agg({
            "input_tokens": "sum",
            "output_tokens": "sum",
            "cached_input_tokens": "sum",
            "total_tokens": "sum",
            "calculated_cost": "sum",
            "user_id": "count"
        }).reset_index()
        
        grouped.rename(columns={"user_id": "request_count"}, inplace=True)
        grouped["calculated_cost"] = grouped["calculated_cost"].round(4)
        
        return grouped.to_dict(orient="records")

    @classmethod
    async def get_breakdown(
        cls,
        user_id: str,
        dimension: str = "provider",  # provider, model, project, authenticity
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> List[Dict[str, Any]]:
        records = await cls.get_user_records(user_id, start_date, end_date)
        if not records:
            return []
            
        df = pd.DataFrame(records)
        dim_col = f"{dimension}_id" if dimension in ["provider", "model", "project"] else dimension
        if dim_col not in df.columns:
            return []
            
        df[dim_col] = df[dim_col].fillna("Unassigned")
        grouped = df.groupby(dim_col).agg({
            "total_tokens": "sum",
            "input_tokens": "sum",
            "output_tokens": "sum",
            "cached_input_tokens": "sum",
            "calculated_cost": "sum",
            "user_id": "count"
        }).reset_index()
        
        grouped.rename(columns={dim_col: "name", "user_id": "request_count"}, inplace=True)
        grouped["calculated_cost"] = grouped["calculated_cost"].round(4)
        grouped.sort_values(by="total_tokens", ascending=False, inplace=True)
        return grouped.to_dict(orient="records")
