import pytest
from datetime import datetime
from app.adapters.anthropic_adapter import AnthropicAdapter
from app.adapters.openai_adapter import OpenAIAdapter
from app.adapters.antigravity_adapter import AntigravityAdapter
from app.utils.deduplication import compute_usage_hash

def test_deduplication_hash():
    now = datetime(2026, 11, 23, 12, 0, 0)
    h1 = compute_usage_hash("anthropic", "claude-3-5-sonnet", now, 1000, 200, "sess-1")
    h2 = compute_usage_hash("anthropic", "claude-3-5-sonnet", now, 1000, 200, "sess-1")
    h3 = compute_usage_hash("anthropic", "claude-3-5-sonnet", now, 1001, 200, "sess-1")
    
    assert h1 == h2
    assert h1 != h3

def test_anthropic_csv_parser():
    adapter = AnthropicAdapter()
    sample_csv = """Date,Model,Input Tokens,Output Tokens,Cache Read Tokens,Cache Creation Tokens,Cost
2026-11-20T10:00:00Z,claude-3-5-sonnet,5000,1200,2000,1000,0.035
2026-11-20T11:00:00Z,claude-3-5-haiku,3000,800,0,0,0.0056
"""
    records = adapter.parse_export(sample_csv, "usage.csv")
    assert len(records) == 2
    assert records[0].model_id == "claude-3-5-sonnet"
    assert records[0].input_tokens == 5000
    assert records[0].output_tokens == 1200
    assert records[0].cached_input_tokens == 2000
    assert records[0].cache_creation_tokens == 1000
    assert records[0].total_tokens == 9200
    assert records[0].calculated_cost == 0.035

def test_openai_chatgpt_json_parser():
    adapter = OpenAIAdapter()
    sample_chatgpt = """[
      {
        "id": "conv-1",
        "title": "FastAPI Architecture Discussion",
        "create_time": 1700000000,
        "mapping": {
          "msg-1": {
            "message": {
              "author": {"role": "user"},
              "content": {"parts": ["Hello world how to build architecture?"]}
            }
          },
          "msg-2": {
            "message": {
              "author": {"role": "assistant"},
              "content": {"parts": ["Here is the clean architecture with FastAPI and MongoDB."]}
            }
          }
        }
      }
    ]"""
    records = adapter.parse_export(sample_chatgpt, "conversations.json")
    assert len(records) == 1
    assert records[0].provider_id == "openai"
    assert records[0].authenticity == "ESTIMATED"
    assert records[0].total_tokens > 0

def test_antigravity_transcript_parser():
    adapter = AntigravityAdapter()
    sample_jsonl = """{"timestamp": "2026-11-23T10:00:00Z", "model": "gemini-3.8-flash", "conversation_id": "conv-99", "role": "agent", "usage": {"input_tokens": 4200, "output_tokens": 850, "cached_tokens": 1200}}
{"timestamp": "2026-11-23T10:15:00Z", "model": "gemini-3.8-flash", "conversation_id": "conv-99", "role": "agent", "prompt": "Test prompt text", "response": "Test response text"}
"""
    records = adapter.parse_export(sample_jsonl, "transcript.jsonl")
    assert len(records) == 2
    assert records[0].provider_id == "antigravity"
    assert records[0].input_tokens == 4200
    assert records[0].output_tokens == 850
    assert records[0].cached_input_tokens == 1200
    assert records[0].authenticity == "ACTUAL"
    assert records[1].authenticity == "ESTIMATED"
