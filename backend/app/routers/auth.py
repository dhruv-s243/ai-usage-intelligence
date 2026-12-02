import uuid
from datetime import datetime
from pydantic import BaseModel
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from app.models.user import UserCreate, UserLogin, UserResponse, TokenResponse
from app.auth.security import hash_password, verify_password
from app.auth.jwt import create_access_token
from app.auth.dependencies import get_current_user
from app.database import get_database

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse)
async def register(user_in: UserCreate):
    db = get_database()
    # Check for existing email or username
    existing_user = await db.users.find_one({"$or": [{"email": user_in.email}, {"username": user_in.username}]})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email or username already exists"
        )
        
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    # First registered user becomes admin
    user_count = await db.users.count_documents({})
    is_admin = (user_count == 0)
    
    user_doc = {
        "_id": user_id,
        "email": user_in.email,
        "username": user_in.username,
        "full_name": user_in.full_name,
        "hashed_password": hash_password(user_in.password),
        "timezone": user_in.timezone,
        "currency": user_in.currency,
        "theme": user_in.theme,
        "is_active": True,
        "is_admin": is_admin,
        "created_at": now,
        "updated_at": now
    }
    await db.users.insert_one(user_doc)
    
    token = create_access_token(data={"sub": user_id, "username": user_in.username})
    user_resp = UserResponse(
        id=user_id,
        email=user_in.email,
        username=user_in.username,
        full_name=user_in.full_name,
        timezone=user_in.timezone,
        currency=user_in.currency,
        theme=user_in.theme,
        is_active=True,
        is_admin=is_admin,
        created_at=now,
        updated_at=now
    )
    return TokenResponse(access_token=token, token_type="bearer", user=user_resp)

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    db = get_database()
    user = await db.users.find_one({
        "$or": [{"email": credentials.username_or_email}, {"username": credentials.username_or_email}]
    })
    if not user or not verify_password(credentials.password, user.get("hashed_password", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password"
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated"
        )
        
    token = create_access_token(data={"sub": user["_id"], "username": user["username"]})
    user_resp = UserResponse(
        id=user["_id"],
        email=user["email"],
        username=user["username"],
        full_name=user.get("full_name"),
        timezone=user.get("timezone", "UTC"),
        currency=user.get("currency", "USD"),
        theme=user.get("theme", "dark"),
        is_active=user.get("is_active", True),
        is_admin=user.get("is_admin", False),
        created_at=user.get("created_at", datetime.utcnow()),
        updated_at=user.get("updated_at", datetime.utcnow())
    )
    return TokenResponse(access_token=token, token_type="bearer", user=user_resp)

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["_id"],
        email=current_user["email"],
        username=current_user["username"],
        full_name=current_user.get("full_name"),
        timezone=current_user.get("timezone", "UTC"),
        currency=current_user.get("currency", "USD"),
        theme=current_user.get("theme", "dark"),
        is_active=current_user.get("is_active", True),
        is_admin=current_user.get("is_admin", False),
        created_at=current_user.get("created_at", datetime.utcnow()),
        updated_at=current_user.get("updated_at", datetime.utcnow())
    )

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    timezone: Optional[str] = None
    currency: Optional[str] = None
    theme: Optional[str] = None

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str

@router.put("/profile", response_model=UserResponse)
async def update_profile(
    profile_in: UserProfileUpdate,
    current_user: dict = Depends(get_current_user)
):
    db = get_database()
    updates = {"updated_at": datetime.utcnow()}
    if profile_in.full_name is not None:
        updates["full_name"] = profile_in.full_name
    if profile_in.timezone is not None:
        updates["timezone"] = profile_in.timezone
    if profile_in.currency is not None:
        updates["currency"] = profile_in.currency
    if profile_in.theme is not None:
        updates["theme"] = profile_in.theme

    await db.users.update_one({"_id": current_user["_id"]}, {"$set": updates})
    updated_user = await db.users.find_one({"_id": current_user["_id"]})
    return UserResponse(
        id=updated_user["_id"],
        email=updated_user["email"],
        username=updated_user["username"],
        full_name=updated_user.get("full_name"),
        timezone=updated_user.get("timezone", "UTC"),
        currency=updated_user.get("currency", "USD"),
        theme=updated_user.get("theme", "dark"),
        is_active=updated_user.get("is_active", True),
        is_admin=updated_user.get("is_admin", False),
        created_at=updated_user.get("created_at", datetime.utcnow()),
        updated_at=updated_user.get("updated_at", datetime.utcnow())
    )

@router.put("/password")
async def change_password(
    pw_in: PasswordChangeRequest,
    current_user: dict = Depends(get_current_user)
):
    db = get_database()
    if not verify_password(pw_in.current_password, current_user.get("hashed_password", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    if len(pw_in.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters long"
        )
    hashed = hash_password(pw_in.new_password)
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"hashed_password": hashed, "updated_at": datetime.utcnow()}}
    )
    return {"message": "Password changed successfully"}

@router.get("/user-stats")
async def get_user_stats(current_user: dict = Depends(get_current_user)):
    db = get_database()
    user_id = current_user["_id"]
    
    pipeline = [
        {"$match": {"user_id": user_id}},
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
    
    sess_count = await db.ai_sessions.count_documents({"user_id": user_id})
    proj_count = await db.projects.count_documents({"user_id": user_id})
    alert_count = await db.alerts.count_documents({"user_id": user_id, "status": "UNREAD"})
    
    return {
        "user_id": user_id,
        "total_tokens": tot_tok,
        "total_cost": round(tot_cost, 4),
        "total_records": tot_rec,
        "total_sessions": sess_count,
        "total_projects": proj_count,
        "unread_alerts": alert_count
    }
