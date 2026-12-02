from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class DataSource(str, Enum):
    API = "API"
    LOG_PARSER = "LOG_PARSER"
    CSV_IMPORT = "CSV_IMPORT"
    JSON_IMPORT = "JSON_IMPORT"
    MANUAL = "MANUAL"

class AuthenticityType(str, Enum):
    ACTUAL = "ACTUAL"
    IMPORTED = "IMPORTED"
    ESTIMATED = "ESTIMATED"
    UNAVAILABLE = "UNAVAILABLE"

class UsageRecordBase(BaseModel):
    provider_id: str
    model_id: str
    project_id: Optional[str] = None
    session_id: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    
    # Token metrics
    input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)
    cached_input_tokens: int = Field(default=0, ge=0)
    cache_creation_tokens: int = Field(default=0, ge=0)
    total_tokens: int = Field(default=0, ge=0)
    
    # Costs
    calculated_cost: float = Field(default=0.0, ge=0.0)
    billed_cost: Optional[float] = None
    
    # Metadata & Quality
    data_source: DataSource = DataSource.MANUAL
    authenticity: AuthenticityType = AuthenticityType.ACTUAL
    latency_ms: Optional[int] = None
    notes: Optional[str] = None
    raw_payload_hash: Optional[str] = None

class UsageRecordCreate(UsageRecordBase):
    pass

class UsageRecordFilter(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    provider_id: Optional[str] = None
    model_id: Optional[str] = None
    project_id: Optional[str] = None
    session_id: Optional[str] = None
    authenticity: Optional[AuthenticityType] = None

class UsageRecordResponse(UsageRecordBase):
    id: str
    user_id: str
    provider_name: Optional[str] = None
    model_name: Optional[str] = None
    project_name: Optional[str] = None
    created_at: datetime
