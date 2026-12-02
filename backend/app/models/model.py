from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class AIModelBase(BaseModel):
    provider_id: str
    model_id: str
    display_name: str
    context_window: int = 128000
    max_output_tokens: Optional[int] = 4096
    supports_caching: bool = True
    supports_vision: bool = False
    is_active: bool = True

class AIModelCreate(AIModelBase):
    pass

class AIModelResponse(AIModelBase):
    id: str
    input_cost_per_m: float = 0.0
    output_cost_per_m: float = 0.0
    cached_read_cost_per_m: float = 0.0
    cached_write_cost_per_m: float = 0.0
    created_at: datetime
