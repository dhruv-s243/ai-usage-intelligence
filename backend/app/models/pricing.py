from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class PricingHistoryBase(BaseModel):
    provider_id: str
    model_id: str
    input_cost_per_m: float = Field(..., ge=0.0, description="Cost per 1M input tokens in USD")
    output_cost_per_m: float = Field(..., ge=0.0, description="Cost per 1M output tokens in USD")
    cached_read_cost_per_m: float = Field(default=0.0, ge=0.0, description="Cost per 1M cached read tokens")
    cached_write_cost_per_m: float = Field(default=0.0, ge=0.0, description="Cost per 1M cache creation tokens")
    effective_from: datetime = Field(default_factory=datetime.utcnow)
    effective_to: Optional[datetime] = None
    notes: Optional[str] = None

class PricingCreate(PricingHistoryBase):
    pass

class PricingResponse(PricingHistoryBase):
    id: str
    provider_name: Optional[str] = None
    model_name: Optional[str] = None
    created_at: datetime
