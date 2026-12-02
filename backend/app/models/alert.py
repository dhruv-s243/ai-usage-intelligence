from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum

class AlertSeverity(str, Enum):
    INFO = "INFO"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"

class AlertStatus(str, Enum):
    UNREAD = "UNREAD"
    READ = "READ"
    DISMISSED = "DISMISSED"

class AlertBase(BaseModel):
    title: str
    message: str
    severity: AlertSeverity = AlertSeverity.INFO
    alert_type: str = "BUDGET_THRESHOLD"
    source: Optional[str] = None
    metadata: Optional[dict] = None

class AlertCreate(AlertBase):
    pass

class AlertResponse(AlertBase):
    id: str
    user_id: str
    status: AlertStatus = AlertStatus.UNREAD
    created_at: datetime
    read_at: Optional[datetime] = None
