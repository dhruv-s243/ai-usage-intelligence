import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from app.auth.dependencies import get_current_user
from app.models.pricing import PricingCreate, PricingResponse
from app.database import get_database

router = APIRouter(prefix="/api/pricing", tags=["Pricing Configuration"])

@router.get("", response_model=List[PricingResponse])
async def list_pricing(current_user: dict = Depends(get_current_user)):
    db = get_database()
    pricing = await db.pricing_history.find({}).sort("model_id", 1).to_list(200)
    providers = {p["_id"]: p["name"] for p in await db.ai_providers.find({}).to_list(100)}
    models = {m["model_id"]: m.get("display_name", m["model_id"]) for m in await db.ai_models.find({}).to_list(200)}
    
    return [
        PricingResponse(
            id=str(p["_id"]),
            provider_id=p["provider_id"],
            model_id=p["model_id"],
            provider_name=providers.get(p["provider_id"], p["provider_id"]),
            model_name=models.get(p["model_id"], p["model_id"]),
            input_cost_per_m=p["input_cost_per_m"],
            output_cost_per_m=p["output_cost_per_m"],
            cached_read_cost_per_m=p.get("cached_read_cost_per_m", 0.0),
            cached_write_cost_per_m=p.get("cached_write_cost_per_m", 0.0),
            effective_from=p["effective_from"],
            effective_to=p.get("effective_to"),
            notes=p.get("notes"),
            created_at=p.get("created_at", datetime.utcnow())
        ) for p in pricing
    ]

@router.post("", response_model=PricingResponse)
async def create_or_update_pricing(pricing_in: PricingCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    p_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Retire old pricing by setting effective_to to now if still open
    await db.pricing_history.update_many(
        {"model_id": pricing_in.model_id, "effective_to": None},
        {"$set": {"effective_to": now}}
    )
    
    doc = {
        "_id": p_id,
        "provider_id": pricing_in.provider_id,
        "model_id": pricing_in.model_id,
        "input_cost_per_m": pricing_in.input_cost_per_m,
        "output_cost_per_m": pricing_in.output_cost_per_m,
        "cached_read_cost_per_m": pricing_in.cached_read_cost_per_m,
        "cached_write_cost_per_m": pricing_in.cached_write_cost_per_m,
        "effective_from": pricing_in.effective_from or now,
        "effective_to": None,
        "notes": pricing_in.notes,
        "created_at": now
    }
    await db.pricing_history.insert_one(doc)
    
    return PricingResponse(
        id=p_id,
        provider_id=doc["provider_id"],
        model_id=doc["model_id"],
        input_cost_per_m=doc["input_cost_per_m"],
        output_cost_per_m=doc["output_cost_per_m"],
        cached_read_cost_per_m=doc["cached_read_cost_per_m"],
        cached_write_cost_per_m=doc["cached_write_cost_per_m"],
        effective_from=doc["effective_from"],
        effective_to=None,
        notes=doc["notes"],
        created_at=now
    )
