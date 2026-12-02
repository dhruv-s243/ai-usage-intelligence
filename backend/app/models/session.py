from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class AISessionBase(BaseModel):
    title: str
    provider_id: str
    model_id: str
    project_id: Optional[str] = None
    start_time: datetime = Field(default_factory=datetime.utcnow)
    end_time: Optional[datetime] = None
    duration_seconds: Optional[int] = 0
    input_tokens: int = 0
    output_tokens: int = 0
    cached_tokens: int = 0
    total_tokens: int = 0
    estimated_cost: float = 0.0
    request_count: int = 0
    data_source: str = "MANUAL"
    notes: Optional[str] = None

class AISessionCreate(AISessionBase):
    pass

class AISessionUpdate(BaseModel):
    title: Optional[str] = None
    project_id: Optional[str] = None
    end_time: Optional[datetime] = None
    notes: Optional[str] = None

class AISessionResponse(AISessionBase):
    id: str
    user_id: str
    provider_name: Optional[str] = None
    model_name: Optional[str] = None
    project_name: Optional[str] = None
    created_at: datetime
