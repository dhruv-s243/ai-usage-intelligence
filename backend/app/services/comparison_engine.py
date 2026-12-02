import pandas as pd
from typing import Dict, Any, List, Optional
from datetime import datetime
from app.services.analytics_engine import AnalyticsEngine
from app.database import get_database

class ComparisonEngine:
    @classmethod
    async def compare_providers(
        cls,
        user_id: str,
        provider_slugs: Optional[List[str]] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Compare AI tools objectively on tokens, cost, requests, session metrics,
        without biased claims about model intelligence based solely on tokens.
        """
        records = await AnalyticsEngine.get_user_records(user_id, start_date, end_date)
        db = get_database()
        
        # Load providers metadata
        all_providers = await db.ai_providers.find({}).to_list(100)
        provider_map = {p["_id"]: p for p in all_providers}
        
        if not records:
            return {
                "comparison_matrix": [],
                "head_to_head": {},
                "summary": "No usage records available for comparison."
            }
            
        df = pd.DataFrame(records)
        if provider_slugs:
            df = df[df["provider_id"].isin(provider_slugs)]
            
        if df.empty:
            return {
                "comparison_matrix": [],
                "head_to_head": {},
                "summary": "No matching records found for specified providers."
            }
            
        # Group metrics by provider
        matrix = []
        for provider_id, group in df.groupby("provider_id"):
            p_meta = provider_map.get(provider_id, {"name": provider_id, "provider_type": "API"})
            total_tok = int(group["total_tokens"].sum())
            req_count = len(group)
            total_cost = round(float(group["calculated_cost"].sum()), 4)
            avg_cost_req = round(total_cost / max(req_count, 1), 5)
            
            # Session metrics
            session_groups = group[group["session_id"].notna()]
            avg_tokens_session = int(session_groups.groupby("session_id")["total_tokens"].sum().mean()) if not session_groups.empty else total_tok
            
            top_model = group["model_id"].mode()[0] if not group["model_id"].empty else "N/A"
            
            matrix.append({
                "provider_id": provider_id,
                "provider_name": p_meta.get("name", provider_id),
                "provider_type": p_meta.get("provider_type", "API"),
                "total_tokens": total_tok,
                "input_tokens": int(group["input_tokens"].sum()),
                "output_tokens": int(group["output_tokens"].sum()),
                "cached_tokens": int(group["cached_input_tokens"].sum()),
                "total_requests": req_count,
                "estimated_cost": total_cost,
                "avg_cost_per_request": avg_cost_req,
                "avg_tokens_per_session": avg_tokens_session,
                "most_used_model": top_model,
                "active_days": int(pd.to_datetime(group["timestamp"]).dt.date.nunique())
            })
            
        # Head-to-Head preset pairings
        head_to_head = {}
        preset_pairs = [
            ("anthropic", "openai", "Claude vs ChatGPT / OpenAI"),
            ("anthropic", "gemini", "Claude vs Gemini"),
            ("antigravity", "anthropic", "Antigravity vs Claude Code"),
            ("openai", "cursor", "ChatGPT vs Cursor")
        ]
        
        matrix_by_id = {item["provider_id"]: item for item in matrix}
        for p1, p2, label in preset_pairs:
            m1 = matrix_by_id.get(p1)
            m2 = matrix_by_id.get(p2)
            if m1 or m2:
                head_to_head[f"{p1}_vs_{p2}"] = {
                    "label": label,
                    "provider_a": m1 or {"provider_id": p1, "provider_name": provider_map.get(p1, {}).get("name", p1), "total_tokens": 0, "estimated_cost": 0.0, "total_requests": 0},
                    "provider_b": m2 or {"provider_id": p2, "provider_name": provider_map.get(p2, {}).get("name", p2), "total_tokens": 0, "estimated_cost": 0.0, "total_requests": 0}
                }
                
        return {
            "comparison_matrix": sorted(matrix, key=lambda x: x["total_tokens"], reverse=True),
            "head_to_head": head_to_head
        }
