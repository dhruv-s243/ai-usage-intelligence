import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from app.auth.dependencies import get_current_user
from app.models.session import AISessionCreate, AISessionUpdate, AISessionResponse
from app.database import get_database

router = APIRouter(prefix="/api/sessions", tags=["Session Monitoring"])

@router.get("", response_model=List[AISessionResponse])
async def list_sessions(
    project_id: Optional[str] = None,
    provider_id: Optional[str] = None,
    limit: int = Query(50, ge=1, le=500),
    current_user: dict = Depends(get_current_user)
):
    db = get_database()
    query = {"user_id": current_user["_id"]}
    if project_id:
        query["project_id"] = project_id
    if provider_id:
        query["provider_id"] = provider_id
        
    cursor = db.ai_sessions.find(query).sort("start_time", -1).limit(limit)
    sessions = await cursor.to_list(limit)
    
    providers = {p["_id"]: p["name"] for p in await db.ai_providers.find({}).to_list(100)}
    projects = {p["_id"]: p["name"] for p in await db.projects.find({"user_id": current_user["_id"]}).to_list(100)}
    
    results = []
    for s in sessions:
        results.append(AISessionResponse(
            id=s["_id"],
            user_id=s["user_id"],
            title=s.get("title", "AI Session"),
            provider_id=s.get("provider_id", ""),
            provider_name=providers.get(s.get("provider_id"), s.get("provider_id")),
            model_id=s.get("model_id", ""),
            project_id=s.get("project_id"),
            project_name=projects.get(s.get("project_id")),
            start_time=s.get("start_time", datetime.utcnow()),
            end_time=s.get("end_time"),
            duration_seconds=s.get("duration_seconds", 0),
            input_tokens=s.get("input_tokens", 0),
            output_tokens=s.get("output_tokens", 0),
            cached_tokens=s.get("cached_tokens", 0),
            total_tokens=s.get("total_tokens", 0),
            estimated_cost=round(s.get("estimated_cost", 0.0), 4),
            request_count=s.get("request_count", 0),
            data_source=s.get("data_source", "MANUAL"),
            notes=s.get("notes"),
            created_at=s.get("created_at", datetime.utcnow())
        ))
    return results

@router.post("", response_model=AISessionResponse)
async def create_session(session_in: AISessionCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    s_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    doc = {
        "_id": s_id,
        "user_id": current_user["_id"],
        "title": session_in.title,
        "provider_id": session_in.provider_id,
        "model_id": session_in.model_id,
        "project_id": session_in.project_id,
        "start_time": session_in.start_time,
        "end_time": session_in.end_time,
        "duration_seconds": session_in.duration_seconds or 0,
        "input_tokens": session_in.input_tokens,
        "output_tokens": session_in.output_tokens,
        "cached_tokens": session_in.cached_tokens,
        "total_tokens": session_in.total_tokens or (session_in.input_tokens + session_in.output_tokens + session_in.cached_tokens),
        "estimated_cost": session_in.estimated_cost,
        "request_count": session_in.request_count or 1,
        "data_source": session_in.data_source,
        "notes": session_in.notes,
        "created_at": now
    }
    await db.ai_sessions.insert_one(doc)
    return AISessionResponse(
        id=s_id,
        user_id=current_user["_id"],
        title=doc["title"],
        provider_id=doc["provider_id"],
        model_id=doc["model_id"],
        project_id=doc["project_id"],
        start_time=doc["start_time"],
        end_time=doc["end_time"],
        duration_seconds=doc["duration_seconds"],
        input_tokens=doc["input_tokens"],
        output_tokens=doc["output_tokens"],
        cached_tokens=doc["cached_tokens"],
        total_tokens=doc["total_tokens"],
        estimated_cost=doc["estimated_cost"],
        request_count=doc["request_count"],
        data_source=doc["data_source"],
        notes=doc["notes"],
        created_at=now
    )

@router.get("/{session_id}")
async def get_session_detail(session_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    session = await db.ai_sessions.find_one({"_id": session_id, "user_id": current_user["_id"]})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    records = await db.usage_records.find({"session_id": session_id, "user_id": current_user["_id"]}).to_list(500)
    return {
        "session": {**session, "id": str(session["_id"])},
        "records": [{**r, "id": str(r["_id"]), "_id": str(r["_id"])} for r in records]
    }
