import json
import csv
import io
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.adapters.base import BaseProviderAdapter
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.utils.deduplication import compute_usage_hash

class CursorAdapter(BaseProviderAdapter):
    provider_slug = "cursor"
    provider_name = "Cursor"

    def get_capabilities(self) -> Dict[str, Any]:
        return {
            "status": "PARTIALLY_SUPPORTED",
            "supports_api": False,
            "supports_export_import": True,
            "supports_local_logs": True,
            "api_description": "Cursor does not offer a public REST API for personal usage. Supported via usage exports and state logs.",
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
        if filename.endswith(".csv"):
            reader = csv.DictReader(io.StringIO(content))
            for row in reader:
                ts_str = row.get("Date") or row.get("timestamp") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()

                model_id = row.get("Model") or row.get("model") or "claude-3-5-sonnet"
                in_tok = int(float(row.get("Input Tokens") or row.get("input_tokens") or 0))
                out_tok = int(float(row.get("Output Tokens") or row.get("output_tokens") or 0))
                req_type = row.get("Type") or row.get("type") or "Composer / Chat"
                
                h = compute_usage_hash("cursor", model_id, ts, in_tok, out_tok, raw_identifier=str(row))
                records.append(UsageRecordCreate(
                    provider_id="cursor",
                    model_id=model_id,
                    project_id=extra_meta.get("project_id") if extra_meta else None,
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    total_tokens=in_tok + out_tok,
                    data_source=DataSource.CSV_IMPORT,
                    authenticity=AuthenticityType.IMPORTED if in_tok > 0 else AuthenticityType.ESTIMATED,
                    notes=f"Cursor: {req_type}",
                    raw_payload_hash=h
                ))
        elif filename.endswith(".json"):
            data = json.loads(content)
            items = data if isinstance(data, list) else data.get("requests", data.get("usage", []))
            for item in items:
                ts_str = item.get("timestamp") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                model_id = item.get("model", "claude-3-5-sonnet")
                in_tok = int(item.get("input_tokens", 0))
                out_tok = int(item.get("output_tokens", 0))
                h = compute_usage_hash("cursor", model_id, ts, in_tok, out_tok, raw_identifier=str(item))
                records.append(UsageRecordCreate(
                    provider_id="cursor",
                    model_id=model_id,
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    total_tokens=in_tok + out_tok,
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
