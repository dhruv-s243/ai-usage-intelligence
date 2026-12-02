from typing import Dict, Type
from app.adapters.base import BaseProviderAdapter
from app.adapters.anthropic_adapter import AnthropicAdapter
from app.adapters.openai_adapter import OpenAIAdapter
from app.adapters.gemini_adapter import GeminiAdapter
from app.adapters.antigravity_adapter import AntigravityAdapter
from app.adapters.cursor_adapter import CursorAdapter
from app.adapters.copilot_adapter import CopilotAdapter
from app.adapters.custom_adapter import CustomProviderAdapter

ADAPTER_REGISTRY: Dict[str, Type[BaseProviderAdapter]] = {
    "anthropic": AnthropicAdapter,
    "openai": OpenAIAdapter,
    "gemini": GeminiAdapter,
    "antigravity": AntigravityAdapter,
    "cursor": CursorAdapter,
    "github_copilot": CopilotAdapter,
    "custom": CustomProviderAdapter
}

def get_adapter(provider_slug: str) -> BaseProviderAdapter:
    adapter_cls = ADAPTER_REGISTRY.get(provider_slug, CustomProviderAdapter)
    return adapter_cls()
