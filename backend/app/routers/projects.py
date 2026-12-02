import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from app.auth.dependencies import get_current_user
from app.models.project import ProjectCreate, ProjectUpdate, ProjectResponse
from app.database import get_database

router = APIRouter(prefix="/api/projects", tags=["Project Tracking"])

@router.get("", response_model=List[ProjectResponse])
async def list_projects(current_user: dict = Depends(get_current_user)):
    db = get_database()
    projects = await db.projects.find({"user_id": current_user["_id"]}).to_list(100)
    
    results = []
    for p in projects:
        p_id = p["_id"]
        # Calculate aggregates
        pipeline = [
            {"$match": {"user_id": current_user["_id"], "project_id": p_id}},
            {"$group": {
                "_id": None,
                "total_tokens": {"$sum": "$total_tokens"},
                "total_cost": {"$sum": "$calculated_cost"},
                "providers": {"$addToSet": "$provider_id"},
                "models": {"$addToSet": "$model_id"}
            }}
        ]
        agg = await db.usage_records.aggregate(pipeline).to_list(1)
        tokens = agg[0]["total_tokens"] if agg else 0
        cost = agg[0]["total_cost"] if agg else 0.0
        used_p = agg[0]["providers"] if agg else []
        used_m = agg[0]["models"] if agg else []
        
        sessions_count = await db.ai_sessions.count_documents({"user_id": current_user["_id"], "project_id": p_id})
        
        results.append(ProjectResponse(
            id=p_id,
            user_id=p["user_id"],
            name=p["name"],
            description=p.get("description"),
            color=p.get("color", "#3B82F6"),
            monthly_budget_usd=p.get("monthly_budget_usd", 0.0),
            monthly_token_cap=p.get("monthly_token_cap", 0),
            is_active=p.get("is_active", True),
            total_tokens=tokens,
            total_cost=round(cost, 4),
            total_sessions=sessions_count,
            used_providers=used_p,
            used_models=used_m,
            created_at=p.get("created_at", datetime.utcnow()),
            updated_at=p.get("updated_at", datetime.utcnow())
        ))
    return results

@router.post("", response_model=ProjectResponse)
async def create_project(project_in: ProjectCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    existing = await db.projects.find_one({"user_id": current_user["_id"], "name": project_in.name})
    if existing:
        raise HTTPException(status_code=400, detail="Project with this name already exists")
        
    p_id = str(uuid.uuid4())
    now = datetime.utcnow()
    doc = {
        "_id": p_id,
        "user_id": current_user["_id"],
        "name": project_in.name,
        "description": project_in.description,
        "color": project_in.color or "#3B82F6",
        "monthly_budget_usd": project_in.monthly_budget_usd or 0.0,
        "monthly_token_cap": project_in.monthly_token_cap or 0,
        "is_active": project_in.is_active,
        "created_at": now,
        "updated_at": now
    }
    await db.projects.insert_one(doc)
    return ProjectResponse(
        id=p_id,
        user_id=current_user["_id"],
        name=doc["name"],
        description=doc["description"],
        color=doc["color"],
        monthly_budget_usd=doc["monthly_budget_usd"],
        monthly_token_cap=doc["monthly_token_cap"],
        is_active=doc["is_active"],
        total_tokens=0,
        total_cost=0.0,
        total_sessions=0,
        used_providers=[],
        used_models=[],
        created_at=now,
        updated_at=now
    )

@router.get("/{project_id}/analytics")
async def get_project_analytics(project_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    records = await db.usage_records.find({"user_id": current_user["_id"], "project_id": project_id}).sort("timestamp", -1).to_list(1000)
    
    total_tokens = sum(r.get("total_tokens", 0) for r in records)
    total_cost = sum(r.get("calculated_cost", 0.0) for r in records)
    
    return {
        "project_id": project_id,
        "total_records": len(records),
        "total_tokens": total_tokens,
        "total_cost": round(total_cost, 4),
        "recent_records": [{**r, "id": str(r["_id"]), "_id": str(r["_id"])} for r in records[:50]]
    }
