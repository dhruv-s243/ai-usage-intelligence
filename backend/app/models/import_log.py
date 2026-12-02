from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class ImportLogResponse(BaseModel):
    id: str
    user_id: str
    filename: str
    file_type: str  # CSV, JSON, LOG
    provider_id: Optional[str] = None
    rows_parsed: int = 0
    records_inserted: int = 0
    duplicates_skipped: int = 0
    errors_encountered: int = 0
    error_details: Optional[List[str]] = None
    imported_at: datetime
