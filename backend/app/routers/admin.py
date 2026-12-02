import uuid
import psutil
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr
from fastapi import APIRouter, Depends, HTTPException, status
from app.auth.dependencies import get_current_active_admin
from app.auth.security import hash_password
from app.database import get_database

router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])

class AdminUserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None

class AdminUserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    is_admin: bool = False

@router.get("/users")
async def list_all_users(admin_user: dict = Depends(get_current_active_admin)):
    db = get_database()
    users = await db.users.find({}).to_list(200)
    
    results = []
    for u in users:
        u_id = u["_id"]
        # Count records and sum tokens for this user
        pipeline = [
            {"$match": {"user_id": u_id}},
            {"$group": {
                "_id": None,
                "total_tokens": {"$sum": "$total_tokens"},
                "total_cost": {"$sum": "$calculated_cost"},
                "count": {"$sum": 1}
            }}
        ]
        agg = await db.usage_records.aggregate(pipeline).to_list(1)
        tot_tok = agg[0]["total_tokens"] if agg else 0
        tot_cost = agg[0]["total_cost"] if agg else 0.0
        tot_rec = agg[0]["count"] if agg else 0
        
        sess_count = await db.ai_sessions.count_documents({"user_id": u_id})
        
        results.append({
            "id": u_id,
            "username": u.get("username"),
            "email": u.get("email"),
            "full_name": u.get("full_name"),
            "is_active": u.get("is_active", True),
            "is_admin": u.get("is_admin", False),
            "timezone": u.get("timezone", "UTC"),
            "currency": u.get("currency", "USD"),
            "theme": u.get("theme", "dark"),
            "created_at": u.get("created_at"),
            "total_tokens": tot_tok,
            "total_cost": round(tot_cost, 4),
            "total_records": tot_rec,
            "total_sessions": sess_count
        })
    return results

@router.post("/users")
async def create_user_by_admin(
    user_in: AdminUserCreate,
    admin_user: dict = Depends(get_current_active_admin)
):
    db = get_database()
    existing = await db.users.find_one({"$or": [{"email": user_in.email}, {"username": user_in.username}]})
    if existing:
        raise HTTPException(status_code=400, detail="User with this email or username already exists")
        
    u_id = str(uuid.uuid4())
    now = datetime.utcnow()
    doc = {
        "_id": u_id,
        "username": user_in.username,
        "email": user_in.email,
        "full_name": user_in.full_name,
        "hashed_password": hash_password(user_in.password),
        "is_admin": user_in.is_admin,
        "is_active": True,
        "timezone": "UTC",
        "currency": "USD",
        "theme": "dark",
        "created_at": now,
        "updated_at": now
    }
    await db.users.insert_one(doc)
    return {"message": "User created successfully", "user_id": u_id}

@router.put("/users/{user_id}")
async def update_user_by_admin(
    user_id: str,
    update_in: AdminUserUpdate,
    admin_user: dict = Depends(get_current_active_admin)
):
    db = get_database()
    target_user = await db.users.find_one({"_id": user_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Prevent self-deactivation of admin
    if user_id == admin_user["_id"] and update_in.is_active is False:
        raise HTTPException(status_code=400, detail="Administrators cannot deactivate their own account")
        
    updates = {"updated_at": datetime.utcnow()}
    if update_in.full_name is not None:
        updates["full_name"] = update_in.full_name
    if update_in.email is not None:
        updates["email"] = update_in.email
    if update_in.is_active is not None:
        updates["is_active"] = update_in.is_active
    if update_in.is_admin is not None:
        updates["is_admin"] = update_in.is_admin
        
    await db.users.update_one({"_id": user_id}, {"$set": updates})
    return {"message": "User updated successfully"}

@router.delete("/users/{user_id}")
async def delete_user_by_admin(
    user_id: str,
    admin_user: dict = Depends(get_current_active_admin)
):
    if user_id == admin_user["_id"]:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")
    db = get_database()
    await db.users.delete_one({"_id": user_id})
    # Also clean user data
    await db.usage_records.delete_many({"user_id": user_id})
    await db.ai_sessions.delete_many({"user_id": user_id})
    await db.projects.delete_many({"user_id": user_id})
    await db.budgets.delete_many({"user_id": user_id})
    await db.alerts.delete_many({"user_id": user_id})
    return {"message": "User and associated records deleted"}

@router.get("/system-stats")
async def get_system_stats(admin_user: dict = Depends(get_current_active_admin)):
    db = get_database()
    
    # Collection counts
    user_count = await db.users.count_documents({})
    provider_count = await db.ai_providers.count_documents({})
    model_count = await db.ai_models.count_documents({})
    pricing_count = await db.pricing_history.count_documents({})
    record_count = await db.usage_records.count_documents({})
    session_count = await db.ai_sessions.count_documents({})
    project_count = await db.projects.count_documents({})
    budget_count = await db.budgets.count_documents({})
    alert_count = await db.alerts.count_documents({})
    import_count = await db.import_history.count_documents({})
    
    # Global aggregates
    pipeline = [
        {"$group": {
            "_id": None,
            "total_tokens": {"$sum": "$total_tokens"},
            "total_cost": {"$sum": "$calculated_cost"}
        }}
    ]
    agg = await db.usage_records.aggregate(pipeline).to_list(1)
    global_tokens = agg[0]["total_tokens"] if agg else 0
    global_cost = agg[0]["total_cost"] if agg else 0.0
    
    # Host hardware metrics via psutil
    cpu_percent = psutil.cpu_percent(interval=0.1)
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    
    return {
        "status": "HEALTHY",
        "timestamp": datetime.utcnow().isoformat(),
        "database": {
            "name": db.name,
            "status": "Connected & Indexed",
            "collections": {
                "users": user_count,
                "ai_providers": provider_count,
                "ai_models": model_count,
                "pricing_history": pricing_count,
                "usage_records": record_count,
                "ai_sessions": session_count,
                "projects": project_count,
                "budgets": budget_count,
                "alerts": alert_count,
                "import_history": import_count
            }
        },
        "totals": {
            "global_tokens_consumed": global_tokens,
            "global_estimated_cost_usd": round(global_cost, 4),
            "total_registered_users": user_count
        },
        "system": {
            "cpu_usage_percent": cpu_percent,
            "memory_used_mb": round(memory.used / (1024 * 1024), 1),
            "memory_total_mb": round(memory.total / (1024 * 1024), 1),
            "memory_percent": memory.percent,
            "disk_percent": disk.percent
        }
    }
