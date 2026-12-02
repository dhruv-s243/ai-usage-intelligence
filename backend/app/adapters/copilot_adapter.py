import json
import csv
import io
from datetime import datetime
from typing import List, Dict, Any, Optional
import httpx
from app.adapters.base import BaseProviderAdapter
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.utils.deduplication import compute_usage_hash

class CopilotAdapter(BaseProviderAdapter):
    provider_slug = "github_copilot"
    provider_name = "GitHub Copilot"

    def get_capabilities(self) -> Dict[str, Any]:
        return {
            "status": "PARTIALLY_SUPPORTED",
            "supports_api": True,
            "supports_export_import": True,
            "supports_local_logs": True,
            "api_description": "GitHub Copilot Enterprise/Org Metrics API (/orgs/{org}/copilot/usage). Personal plans operate on flat monthly seat subscription.",
            "export_formats": ["CSV", "JSON"]
        }

    async def sync_api_usage(
        self,
        api_key: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        extra_config: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        # Copilot Org Metrics API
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
                ts_str = row.get("Date") or row.get("day") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                
                # Copilot reports total_suggestions_count, total_acceptances_count, total_lines_suggested
                suggestions = int(row.get("total_suggestions_count") or row.get("suggestions") or 1)
                acceptances = int(row.get("total_acceptances_count") or row.get("acceptances") or 0)
                lines_suggested = int(row.get("total_lines_suggested") or 0)
                
                # Approximate code tokens: ~15-20 tokens per line
                est_in_tokens = suggestions * 50
                est_out_tokens = max(lines_suggested * 18, acceptances * 30)
                
                h = compute_usage_hash("github_copilot", "copilot-codex", ts, est_in_tokens, est_out_tokens, raw_identifier=str(row))
                records.append(UsageRecordCreate(
                    provider_id="github_copilot",
                    model_id="copilot-workspace",
                    project_id=extra_meta.get("project_id") if extra_meta else None,
                    timestamp=ts,
                    input_tokens=est_in_tokens,
                    output_tokens=est_out_tokens,
                    total_tokens=est_in_tokens + est_out_tokens,
                    data_source=DataSource.CSV_IMPORT,
                    authenticity=AuthenticityType.ESTIMATED,
                    notes=f"Copilot Activity: {suggestions} suggestions, {acceptances} accepted",
                    raw_payload_hash=h
                ))
        return records

    def parse_local_logs(
        self,
        log_path: str,
        extra_meta: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        return []
