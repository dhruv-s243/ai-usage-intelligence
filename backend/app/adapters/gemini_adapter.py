import json
import csv
import io
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.adapters.base import BaseProviderAdapter
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.utils.deduplication import compute_usage_hash

class GeminiAdapter(BaseProviderAdapter):
    provider_slug = "gemini"
    provider_name = "Google Gemini"

    def get_capabilities(self) -> Dict[str, Any]:
        return {
            "status": "CONNECTED",
            "supports_api": True,
            "supports_export_import": True,
            "supports_local_logs": False,
            "api_description": "Google AI Studio Developer API (usageMetadata) & Vertex AI metrics.",
            "export_formats": ["JSON", "CSV"]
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
        if filename.endswith(".json"):
            data = json.loads(content)
            items = data if isinstance(data, list) else data.get("usage", data.get("records", []))
            for item in items:
                # Support Gemini usageMetadata: promptTokenCount, candidatesTokenCount, cachedContentTokenCount
                usage_meta = item.get("usageMetadata", item)
                in_tok = int(usage_meta.get("promptTokenCount", usage_meta.get("input_tokens", 0)))
                out_tok = int(usage_meta.get("candidatesTokenCount", usage_meta.get("output_tokens", 0)))
                cached_tok = int(usage_meta.get("cachedContentTokenCount", usage_meta.get("cached_tokens", 0)))
                total_tok = int(usage_meta.get("totalTokenCount", in_tok + out_tok))
                
                model_id = item.get("model", "gemini-1.5-pro")
                ts_str = item.get("timestamp") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                    
                h = compute_usage_hash("gemini", model_id, ts, in_tok, out_tok, raw_identifier=str(item))
                records.append(UsageRecordCreate(
                    provider_id="gemini",
                    model_id=model_id,
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    cached_input_tokens=cached_tok,
                    total_tokens=total_tok,
                    data_source=DataSource.JSON_IMPORT,
                    authenticity=AuthenticityType.IMPORTED,
                    raw_payload_hash=h
                ))
        elif filename.endswith(".csv"):
            reader = csv.DictReader(io.StringIO(content))
            for row in reader:
                ts_str = row.get("Date") or row.get("timestamp") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                model_id = row.get("Model") or row.get("model") or "gemini-1.5-pro"
                in_tok = int(row.get("Prompt Tokens") or row.get("prompt_tokens") or 0)
                out_tok = int(row.get("Candidate Tokens") or row.get("candidates_tokens") or 0)
                cached_tok = int(row.get("Cached Tokens") or 0)
                h = compute_usage_hash("gemini", model_id, ts, in_tok, out_tok, raw_identifier=str(row))
                records.append(UsageRecordCreate(
                    provider_id="gemini",
                    model_id=model_id,
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    cached_input_tokens=cached_tok,
                    total_tokens=in_tok + out_tok,
                    data_source=DataSource.CSV_IMPORT,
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
