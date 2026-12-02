import hashlib
from datetime import datetime
from typing import Optional

def compute_usage_hash(
    provider_id: str,
    model_id: str,
    timestamp: datetime,
    input_tokens: int,
    output_tokens: int,
    session_id: Optional[str] = None,
    raw_identifier: Optional[str] = None
) -> str:
    """Generate a unique SHA-256 fingerprint for deduplication."""
    ts_str = timestamp.strftime("%Y-%m-%dT%H:%M:%S") if isinstance(timestamp, datetime) else str(timestamp)
    raw = f"{provider_id}|{model_id}|{ts_str}|{input_tokens}|{output_tokens}|{session_id or ''}|{raw_identifier or ''}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()
