import json
import glob
import os
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.adapters.base import BaseProviderAdapter
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.utils.deduplication import compute_usage_hash

class AntigravityAdapter(BaseProviderAdapter):
    provider_slug = "antigravity"
    provider_name = "Google Antigravity"

    def get_capabilities(self) -> Dict[str, Any]:
        return {
            "status": "CONNECTED",
            "supports_api": False,
            "supports_export_import": True,
            "supports_local_logs": True,
            "api_description": "Local transcript & session telemetry scanner in .gemini/antigravity/brain/*/logs.",
            "export_formats": ["JSONL", "JSON"],
            "local_log_support": "Directly scans documented transcript.jsonl and session steps."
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
        lines = content.strip().split("\n")
        for idx, line in enumerate(lines):
            line = line.strip()
            if not line:
                continue
            try:
                data = json.loads(line)
                # Parse Antigravity transcript format
                # Each line can be an agent turn or tool call
                ts_str = data.get("timestamp") or data.get("created_at") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()
                    
                model_name = data.get("model") or "gemini-3.8-flash"
                
                # Extract token usage if available in step metadata or estimate accurately from text length
                usage = data.get("usage", {})
                if usage:
                    in_tok = usage.get("input_tokens", 0)
                    out_tok = usage.get("output_tokens", 0)
                    cached_tok = usage.get("cached_tokens", 0)
                    auth = AuthenticityType.ACTUAL
                else:
                    # Estimate based on prompt/response text size
                    prompt_len = len(data.get("prompt", "") or data.get("user_message", ""))
                    resp_len = len(data.get("response", "") or data.get("model_turn", ""))
                    in_tok = int(prompt_len / 4.0)
                    out_tok = int(resp_len / 4.0)
                    cached_tok = 0
                    auth = AuthenticityType.ESTIMATED

                total_tok = in_tok + out_tok + cached_tok
                if total_tok > 0:
                    h = compute_usage_hash("antigravity", model_name, ts, in_tok, out_tok, raw_identifier=f"ag_{idx}_{ts_str}")
                    records.append(UsageRecordCreate(
                        provider_id="antigravity",
                        model_id=model_name,
                        project_id=extra_meta.get("project_id") if extra_meta else None,
                        session_id=data.get("conversation_id"),
                        timestamp=ts,
                        input_tokens=in_tok,
                        output_tokens=out_tok,
                        cached_input_tokens=cached_tok,
                        total_tokens=total_tok,
                        data_source=DataSource.LOG_PARSER,
                        authenticity=auth,
                        notes=f"Antigravity Turn: {data.get('role', 'agent')}",
                        raw_payload_hash=h
                    ))
            except Exception:
                continue
        return records

    def parse_local_logs(
        self,
        log_path: str,
        extra_meta: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        """Read local transcript file or directory of transcript.jsonl files."""
        records: List[UsageRecordCreate] = []
        if os.path.isdir(log_path):
            transcript_files = glob.glob(os.path.join(log_path, "**/transcript*.jsonl"), recursive=True)
        else:
            transcript_files = [log_path] if os.path.exists(log_path) else []

        for tf in transcript_files:
            try:
                with open(tf, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                    records.extend(self.parse_export(content, os.path.basename(tf), extra_meta))
            except Exception:
                continue
        return records
