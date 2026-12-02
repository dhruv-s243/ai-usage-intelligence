from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class ProviderStatus(str, Enum):
    CONNECTED = "CONNECTED"
    AVAILABLE = "AVAILABLE"
    PARTIALLY_SUPPORTED = "PARTIALLY_SUPPORTED"
    UNAVAILABLE = "UNAVAILABLE"
    ERROR = "ERROR"

class ProviderType(str, Enum):
    API = "API"
    DESKTOP_ASSISTANT = "DESKTOP_ASSISTANT"
    SEAT_SUBSCRIPTION = "SEAT_SUBSCRIPTION"
    CUSTOM = "CUSTOM"

class AIProviderBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    provider_type: ProviderType = ProviderType.API
    website: Optional[str] = None
    icon: Optional[str] = None
    supports_api: bool = True
    supports_export_import: bool = True
    supports_local_logs: bool = False
    is_active: bool = True

class AIProviderCreate(AIProviderBase):
    api_key: Optional[str] = None
    api_endpoint: Optional[str] = None
    custom_headers: Optional[Dict[str, str]] = None

class AIProviderUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    api_key: Optional[str] = None
    api_endpoint: Optional[str] = None
    status: Optional[ProviderStatus] = None

class AIProviderResponse(AIProviderBase):
    id: str
    status: ProviderStatus = ProviderStatus.AVAILABLE
    has_credentials: bool = False
    masked_key: Optional[str] = None
    last_sync_at: Optional[datetime] = None
    total_records: int = 0
    total_tokens: int = 0
    total_cost: float = 0.0
    created_at: datetime
