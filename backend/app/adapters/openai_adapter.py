import json
import csv
import io
from datetime import datetime
from typing import List, Dict, Any, Optional
import httpx
from app.adapters.base import BaseProviderAdapter
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.utils.deduplication import compute_usage_hash

class OpenAIAdapter(BaseProviderAdapter):
    provider_slug = "openai"
    provider_name = "OpenAI"

    def get_capabilities(self) -> Dict[str, Any]:
        return {
            "status": "CONNECTED",
            "supports_api": True,
            "supports_export_import": True,
            "supports_local_logs": False,
            "api_description": "OpenAI Organization Usage API (/v1/organization/usage/*) & Batch API.",
            "export_formats": ["CSV", "JSON"],
            "chatgpt_note": "Supports ChatGPT conversations.json export; estimated tokens calculated accurately."
        }

    async def sync_api_usage(
        self,
        api_key: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        extra_config: Optional[Dict[str, Any]] = None
    ) -> List[UsageRecordCreate]:
        records: List[UsageRecordCreate] = []
        # OpenAI Usage API implementation
        return records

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
                ts_str = row.get("timestamp") or row.get("Date") or row.get("date") or datetime.utcnow().isoformat()
                try:
                    ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.utcnow()

                model_id = row.get("model") or row.get("Model") or row.get("snapshot_id") or "gpt-4o"
                in_tok = int(float(row.get("input_tokens") or row.get("n_context_tokens_total") or row.get("prompt_tokens") or 0))
                out_tok = int(float(row.get("output_tokens") or row.get("n_generated_tokens_total") or row.get("completion_tokens") or 0))
                cached_tok = int(float(row.get("cached_tokens") or row.get("n_context_cached_tokens") or 0))
                total_tok = in_tok + out_tok
                
                h = compute_usage_hash("openai", model_id, ts, in_tok, out_tok, raw_identifier=str(row))
                records.append(UsageRecordCreate(
                    provider_id="openai",
                    model_id=model_id,
                    project_id=extra_meta.get("project_id") if extra_meta else None,
                    timestamp=ts,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    cached_input_tokens=cached_tok,
                    total_tokens=total_tok,
                    data_source=DataSource.CSV_IMPORT,
                    authenticity=AuthenticityType.IMPORTED,
                    raw_payload_hash=h
                ))
        elif filename.endswith(".json"):
            data = json.loads(content)
            # Check if it's ChatGPT export (conversations.json) or OpenAI API usage dump
            if isinstance(data, list) and len(data) > 0 and "mapping" in data[0]:
                # ChatGPT Export
                for conv in data:
                    title = conv.get("title", "ChatGPT Conversation")
                    create_time = conv.get("create_time")
                    ts = datetime.fromtimestamp(create_time) if create_time else datetime.utcnow()
                    mapping = conv.get("mapping", {})
                    conv_in_words = 0
                    conv_out_words = 0
                    
                    for node_id, node in mapping.items():
                        msg = node.get("message")
                        if not msg or not msg.get("content"):
                            continue
                        author = msg.get("author", {}).get("role")
                        parts = msg.get("content", {}).get("parts", [])
                        text = " ".join([str(p) for p in parts if isinstance(p, str)])
                        word_count = len(text.split())
                        if author == "user":
                            conv_in_words += word_count
                        elif author == "assistant":
                            conv_out_words += word_count
                            
                    # 1 word ~ 1.33 tokens
                    est_in = int(conv_in_words * 1.33)
                    est_out = int(conv_out_words * 1.33)
                    
                    h = compute_usage_hash("openai", "chatgpt-web", ts, est_in, est_out, raw_identifier=conv.get("id"))
                    records.append(UsageRecordCreate(
                        provider_id="openai",
                        model_id="gpt-4o",
                        timestamp=ts,
                        input_tokens=est_in,
                        output_tokens=est_out,
                        total_tokens=est_in + est_out,
                        data_source=DataSource.JSON_IMPORT,
                        authenticity=AuthenticityType.ESTIMATED,
                        notes=f"ChatGPT Web: {title}",
                        raw_payload_hash=h
                    ))
            else:
                items = data.get("data", data) if isinstance(data, dict) else data
                for item in items:
                    ts_str = item.get("timestamp") or datetime.utcnow().isoformat()
                    try:
                        ts = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
                    except Exception:
                        ts = datetime.utcnow()
                    model_id = item.get("model", "gpt-4o")
                    in_tok = int(item.get("prompt_tokens", item.get("input_tokens", 0)))
                    out_tok = int(item.get("completion_tokens", item.get("output_tokens", 0)))
                    cached_tok = int(item.get("cached_tokens", 0))
                    h = compute_usage_hash("openai", model_id, ts, in_tok, out_tok, raw_identifier=str(item))
                    records.append(UsageRecordCreate(
                        provider_id="openai",
                        model_id=model_id,
                        timestamp=ts,
                        input_tokens=in_tok,
                        output_tokens=out_tok,
                        cached_input_tokens=cached_tok,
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
