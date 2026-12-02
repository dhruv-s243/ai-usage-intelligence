import json
import csv
import io
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.adapters.base import BaseProviderAdapter
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.utils.deduplication import compute_usage_hash

class CustomProviderAdapter(BaseProviderAdapter):
    provider_slug = "custom"
    provider_name = "Custom / Generic AI"

    def get_capabilities(self) -> Dict[str, Any]:
        return {
            "status": "AVAILABLE",
            "supports_api": True,
            "supports_export_import": True,
            "supports_local_logs": True,
            "api_description": "Supports any OpenAI-compatible endpoint (Ollama, vLLM, LM Studio, DeepSeek, OpenRouter) and custom usage CSV/JSON.",
            "export_formats": ["CSV", "JSON"]
        }

    async def sync_api_usage(
        self,
        api_key: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        extra_config: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        return []

    def parse_export(
        self,
        content: str,
        filename: str,
        extra_meta: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        records: List[UsageRecordCreate] = []
        provider_id = (extra_meta or {}).get("provider_id", "custom")
        model_fallback = (extra_meta or {}).get("model_id", "custom-model")
        
        if filename.endswith(".csv"):
            reader = csv.DictReader(io.StringIO(content))
            for row in reader:
                ts_str = row.get("timestamp") or row.get("date") or row.get("Date") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                    
                model_id = row.get("model") or row.get("model_id") or model_fallback
                in_tok = int(float(row.get("input_tokens") or row.get("prompt_tokens") or 0))
                out_tok = int(float(row.get("output_tokens") or row.get("completion_tokens") or 0))
                cached_tok = int(float(row.get("cached_tokens") or 0))
                total_tok = in_tok + out_tok + cached_tok
                
                h = compute_usage_hash(provider_id, model_id, ts, in_tok, out_tok, raw_identifier=str(row))
                records.append(UsageRecordCreate(
                    provider_id=provider_id,
                    model_id=model_id,
                    project_id=(extra_meta or {}).get("project_id"),
                    session_id=row.get("session_id"),
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    cached_input_tokens=cached_tok,
                    total_tokens=total_tok,
                    data_source=DataSource.CSV_IMPORT,
                    authenticity=AuthenticityType.IMPORTED,
                    notes=row.get("notes"),
                    raw_payload_hash=h
                ))
        elif filename.endswith(".json"):
            data = json.loads(content)
            items = data if isinstance(data, list) else data.get("records", data.get("usage", [data]))
            for item in items:
                ts_str = item.get("timestamp") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                model_id = item.get("model") or item.get("model_id") or model_fallback
                in_tok = int(item.get("input_tokens", item.get("prompt_tokens", 0)))
                out_tok = int(item.get("output_tokens", item.get("completion_tokens", 0)))
                cached_tok = int(item.get("cached_tokens", 0))
                total_tok = in_tok + out_tok + cached_tok
                
                h = compute_usage_hash(provider_id, model_id, ts, in_tok, out_tok, raw_identifier=str(item))
                records.append(UsageRecordCreate(
                    provider_id=provider_id,
                    model_id=model_id,
                    project_id=(extra_meta or {}).get("project_id"),
                    session_id=item.get("session_id"),
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    cached_input_tokens=cached_tok,
                    total_tokens=total_tok,
                    data_source=DataSource.JSON_IMPORT,
                    authenticity=AuthenticityType.IMPORTED,
                    raw_payload_hash=h
                ))
        return records

    def parse_local_logs(
        self,
        log_path: str,
        extra_meta: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        return []
