from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum

class BudgetPeriod(str, Enum):
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"

class BudgetScope(str, Enum):
    GLOBAL = "GLOBAL"
    PROVIDER = "PROVIDER"
    PROJECT = "PROJECT"

class BudgetBase(BaseModel):
    name: str
    scope: BudgetScope = BudgetScope.GLOBAL
    target_id: Optional[str] = None  # provider_id or project_id if scoped
    period: BudgetPeriod = BudgetPeriod.MONTHLY
    spending_limit_usd: Optional[float] = None
    token_limit: Optional[int] = None
    threshold_percent: int = Field(default=80, ge=1, le=100)
    notify_email: bool = False
    notify_in_app: bool = True
    is_active: bool = True

class BudgetCreate(BudgetBase):
    pass

class BudgetUpdate(BaseModel):
    name: Optional[str] = None
    spending_limit_usd: Optional[float] = None
    token_limit: Optional[int] = None
    threshold_percent: Optional[int] = None
    notify_email: Optional[bool] = None
    notify_in_app: Optional[bool] = None
    is_active: Optional[bool] = None

class BudgetResponse(BudgetBase):
    id: str
    user_id: str
    current_spending_usd: float = 0.0
    current_tokens: int = 0
    percent_consumed: float = 0.0
    status: str = "OK"  # OK, WARNING, EXCEEDED
    created_at: datetime
