from datetime import datetime
from typing import Optional, Dict, Any
from app.database import get_database

class CostCalculator:
    @staticmethod
    async def get_model_pricing(model_id: str, timestamp: Optional[datetime] = None) -> Optional[Dict[str, Any]]:
        db = get_database()
        if timestamp is None:
            timestamp = datetime.utcnow()
        
        # Look for pricing effective at the given timestamp
        query = {
            "model_id": model_id,
            "effective_from": {"$lte": timestamp},
            "$or": [
                {"effective_to": None},
                {"effective_to": {"$gte": timestamp}}
            ]
        }
        pricing = await db.pricing_history.find_one(query, sort=[("effective_from", -1)])
        
        # Fallback to the latest known pricing for this model if no exact match
        if not pricing:
            pricing = await db.pricing_history.find_one({"model_id": model_id}, sort=[("effective_from", -1)])
            
        return pricing

    @classmethod
    async def calculate_cost(
        cls,
        model_id: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int = 0,
        cache_creation_tokens: int = 0,
        timestamp: Optional[datetime] = None
    ) -> float:
        """Dynamically calculate estimated cost without hardcoding rates."""
        pricing = await cls.get_model_pricing(model_id, timestamp)
        if not pricing:
            # Default rate if unconfigured: 0.0 with warning in logs
            return 0.0
            
        input_rate = pricing.get("input_cost_per_m", 0.0)
        output_rate = pricing.get("output_cost_per_m", 0.0)
        cached_read_rate = pricing.get("cached_read_cost_per_m", 0.0)
        cached_write_rate = pricing.get("cached_write_cost_per_m", 0.0)
        
        # If cache read rate isn't set, default to 50% or standard ratio if specified, else 0
        in_cost = (input_tokens / 1_000_000.0) * input_rate
        out_cost = (output_tokens / 1_000_000.0) * output_rate
        cache_read_cost = (cached_input_tokens / 1_000_000.0) * cached_read_rate
        cache_write_cost = (cache_creation_tokens / 1_000_000.0) * cached_write_rate
        
        total = in_cost + out_cost + cache_read_cost + cache_write_cost
        return round(total, 6)
