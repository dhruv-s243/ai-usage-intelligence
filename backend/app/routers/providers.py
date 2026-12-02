import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from app.auth.dependencies import get_current_user
from app.auth.security import encrypt_secret, mask_secret
from app.models.provider import AIProviderCreate, AIProviderUpdate, AIProviderResponse, ProviderStatus
from app.adapters import get_adapter
from app.database import get_database

router = APIRouter(prefix="/api/providers", tags=["AI Providers"])

@router.get("", response_model=List[AIProviderResponse])
async def list_providers(current_user: dict = Depends(get_current_user)):
    db = get_database()
    providers = await db.ai_providers.find({}).to_list(100)
    
    # Enrich with usage aggregates for this user
    user_id = current_user["_id"]
    results = []
    for p in providers:
        p_id = p["_id"]
        # Count records and sum tokens
        pipeline = [
            {"$match": {"user_id": user_id, "provider_id": p_id}},
            {"$group": {
                "_id": None,
                "count": {"$sum": 1},
                "total_tokens": {"$sum": "$total_tokens"},
                "total_cost": {"$sum": "$calculated_cost"}
            }}
        ]
        agg = await db.usage_records.aggregate(pipeline).to_list(1)
        cnt = agg[0]["count"] if agg else 0
        tokens = agg[0]["total_tokens"] if agg else 0
        cost = agg[0]["total_cost"] if agg else 0.0
        
        has_key = bool(p.get("api_key_encrypted"))
        masked = mask_secret(p.get("api_key_plain_preview", "")) if has_key else None
        
        results.append(AIProviderResponse(
            id=p_id,
            name=p["name"],
            slug=p["slug"],
            description=p.get("description"),
            provider_type=p.get("provider_type", "API"),
            website=p.get("website"),
            icon=p.get("icon"),
            supports_api=p.get("supports_api", True),
            supports_export_import=p.get("supports_export_import", True),
            supports_local_logs=p.get("supports_local_logs", False),
            is_active=p.get("is_active", True),
            status=p.get("status", ProviderStatus.AVAILABLE),
            has_credentials=has_key,
            masked_key=masked,
            last_sync_at=p.get("last_sync_at"),
            total_records=cnt,
            total_tokens=tokens,
            total_cost=round(cost, 4),
            created_at=p.get("created_at", datetime.utcnow())
        ))
    return results

@router.post("", response_model=AIProviderResponse)
async def create_provider(provider_in: AIProviderCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    existing = await db.ai_providers.find_one({"slug": provider_in.slug})
    if existing:
        raise HTTPException(status_code=400, detail="Provider with this slug already exists")
        
    p_id = provider_in.slug
    encrypted_key = encrypt_secret(provider_in.api_key) if provider_in.api_key else None
    
    doc = {
        "_id": p_id,
        "name": provider_in.name,
        "slug": provider_in.slug,
        "description": provider_in.description,
        "provider_type": provider_in.provider_type.value,
        "website": provider_in.website,
        "icon": provider_in.icon,
        "supports_api": provider_in.supports_api,
        "supports_export_import": provider_in.supports_export_import,
        "supports_local_logs": provider_in.supports_local_logs,
        "is_active": provider_in.is_active,
        "status": ProviderStatus.CONNECTED.value if provider_in.api_key else ProviderStatus.AVAILABLE.value,
        "api_key_encrypted": encrypted_key,
        "api_key_plain_preview": provider_in.api_key[-4:] if provider_in.api_key else None,
        "api_endpoint": provider_in.api_endpoint,
        "custom_headers": provider_in.custom_headers,
        "created_at": datetime.utcnow()
    }
    await db.ai_providers.insert_one(doc)
    
    return AIProviderResponse(
        id=p_id,
        name=doc["name"],
        slug=doc["slug"],
        description=doc["description"],
        provider_type=doc["provider_type"],
        website=doc["website"],
        icon=doc["icon"],
        supports_api=doc["supports_api"],
        supports_export_import=doc["supports_export_import"],
        supports_local_logs=doc["supports_local_logs"],
        is_active=doc["is_active"],
        status=doc["status"],
        has_credentials=bool(encrypted_key),
        masked_key=f"...{doc['api_key_plain_preview']}" if doc.get("api_key_plain_preview") else None,
        created_at=doc["created_at"]
    )

@router.put("/{provider_id}", response_model=AIProviderResponse)
async def update_provider(provider_id: str, update_in: AIProviderUpdate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    provider = await db.ai_providers.find_one({"_id": provider_id})
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
        
    updates = {}
    if update_in.name is not None:
        updates["name"] = update_in.name
    if update_in.description is not None:
        updates["description"] = update_in.description
    if update_in.is_active is not None:
        updates["is_active"] = update_in.is_active
    if update_in.status is not None:
        updates["status"] = update_in.status.value
    if update_in.api_endpoint is not None:
        updates["api_endpoint"] = update_in.api_endpoint
    if update_in.api_key:
        updates["api_key_encrypted"] = encrypt_secret(update_in.api_key)
        updates["api_key_plain_preview"] = update_in.api_key[-4:]
        updates["status"] = ProviderStatus.CONNECTED.value
        
    if updates:
        await db.ai_providers.update_one({"_id": provider_id}, {"$set": updates})
        provider = await db.ai_providers.find_one({"_id": provider_id})
        
    return AIProviderResponse(
        id=provider["_id"],
        name=provider["name"],
        slug=provider["slug"],
        description=provider.get("description"),
        provider_type=provider.get("provider_type", "API"),
        website=provider.get("website"),
        icon=provider.get("icon"),
        supports_api=provider.get("supports_api", True),
        supports_export_import=provider.get("supports_export_import", True),
        supports_local_logs=provider.get("supports_local_logs", False),
        is_active=provider.get("is_active", True),
        status=provider.get("status", ProviderStatus.AVAILABLE),
        has_credentials=bool(provider.get("api_key_encrypted")),
        masked_key=f"...{provider['api_key_plain_preview']}" if provider.get("api_key_plain_preview") else None,
        created_at=provider.get("created_at", datetime.utcnow())
    )

@router.get("/{provider_id}/usage")
async def get_provider_usage(provider_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    records = await db.usage_records.find({"user_id": current_user["_id"], "provider_id": provider_id}).sort("timestamp", -1).to_list(100)
    for r in records:
        r["id"] = str(r["_id"])
        del r["_id"]
    return records
