from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    color: Optional[str] = "#3B82F6"
    monthly_budget_usd: Optional[float] = 0.0
    monthly_token_cap: Optional[int] = 0
    is_active: bool = True

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    monthly_budget_usd: Optional[float] = None
    monthly_token_cap: Optional[int] = None
    is_active: Optional[bool] = None

class ProjectResponse(ProjectBase):
    id: str
    user_id: str
    total_tokens: int = 0
    total_cost: float = 0.0
    total_sessions: int = 0
    used_providers: List[str] = []
    used_models: List[str] = []
    created_at: datetime
    updated_at: datetime
