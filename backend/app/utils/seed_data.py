import uuid
from datetime import datetime, timedelta
import random
from app.database import get_database
from app.auth.security import hash_password
from app.models.usage import DataSource, AuthenticityType

DEFAULT_PROVIDERS = [
    {
        "_id": "anthropic",
        "name": "Anthropic Claude",
        "slug": "anthropic",
        "description": "State-of-the-art Claude models, Claude Code CLI, and prompt caching intelligence.",
        "provider_type": "API",
        "website": "https://anthropic.com",
        "icon": "anthropic",
        "supports_api": True,
        "supports_export_import": True,
        "supports_local_logs": True,
        "is_active": True,
        "status": "AVAILABLE"
    },
    {
        "_id": "openai",
        "name": "OpenAI",
        "slug": "openai",
        "description": "GPT-4o, o1, o3-mini, ChatGPT Web conversations, and OpenAI Usage API.",
        "provider_type": "API",
        "website": "https://openai.com",
        "icon": "openai",
        "supports_api": True,
        "supports_export_import": True,
        "supports_local_logs": False,
        "is_active": True,
        "status": "AVAILABLE"
    },
    {
        "_id": "gemini",
        "name": "Google Gemini",
        "slug": "gemini",
        "description": "Gemini 1.5 Pro/Flash, Gemini 2.0 Flash with massive context windows & multimodal API.",
        "provider_type": "API",
        "website": "https://ai.google.dev",
        "icon": "gemini",
        "supports_api": True,
        "supports_export_import": True,
        "supports_local_logs": False,
        "is_active": True,
        "status": "AVAILABLE"
    },
    {
        "_id": "antigravity",
        "name": "Google Antigravity",
        "slug": "antigravity",
        "description": "Agentic coding IDE with autonomous subagent swarms and local transcript telemetry.",
        "provider_type": "DESKTOP_ASSISTANT",
        "website": "https://antigravity.google",
        "icon": "antigravity",
        "supports_api": False,
        "supports_export_import": True,
        "supports_local_logs": True,
        "is_active": True,
        "status": "AVAILABLE"
    },
    {
        "_id": "cursor",
        "name": "Cursor",
        "slug": "cursor",
        "description": "AI-first code editor with inline completion, multi-file edits and composer chat.",
        "provider_type": "DESKTOP_ASSISTANT",
        "website": "https://cursor.com",
        "icon": "cursor",
        "supports_api": False,
        "supports_export_import": True,
        "supports_local_logs": True,
        "is_active": True,
        "status": "PARTIALLY_SUPPORTED"
    },
    {
        "_id": "github_copilot",
        "name": "GitHub Copilot",
        "slug": "github_copilot",
        "description": "GitHub Copilot Chat & Completion with Enterprise Metrics & seat-based license tracking.",
        "provider_type": "SEAT_SUBSCRIPTION",
        "website": "https://github.com/features/copilot",
        "icon": "copilot",
        "supports_api": True,
        "supports_export_import": True,
        "supports_local_logs": True,
        "is_active": True,
        "status": "PARTIALLY_SUPPORTED"
    },
    {
        "_id": "custom",
        "name": "Custom / Open-Source LLMs",
        "slug": "custom",
        "description": "Self-hosted Ollama, vLLM, LM Studio, DeepSeek, OpenRouter, and custom endpoints.",
        "provider_type": "CUSTOM",
        "website": "",
        "icon": "custom",
        "supports_api": True,
        "supports_export_import": True,
        "supports_local_logs": True,
        "is_active": True,
        "status": "AVAILABLE"
    }
]

DEFAULT_MODELS = [
    # Anthropic
    {"provider_id": "anthropic", "model_id": "claude-3-7-sonnet", "display_name": "Claude 3.7 Sonnet", "context_window": 200000, "in_cost": 3.00, "out_cost": 15.00, "cache_read": 0.30, "cache_write": 3.75},
    {"provider_id": "anthropic", "model_id": "claude-3-5-sonnet", "display_name": "Claude 3.5 Sonnet", "context_window": 200000, "in_cost": 3.00, "out_cost": 15.00, "cache_read": 0.30, "cache_write": 3.75},
    {"provider_id": "anthropic", "model_id": "claude-3-5-haiku", "display_name": "Claude 3.5 Haiku", "context_window": 200000, "in_cost": 0.80, "out_cost": 4.00, "cache_read": 0.08, "cache_write": 1.00},
    # OpenAI
    {"provider_id": "openai", "model_id": "gpt-4o", "display_name": "GPT-4o", "context_window": 128000, "in_cost": 2.50, "out_cost": 10.00, "cache_read": 1.25, "cache_write": 0.0},
    {"provider_id": "openai", "model_id": "gpt-4o-mini", "display_name": "GPT-4o Mini", "context_window": 128000, "in_cost": 0.15, "out_cost": 0.60, "cache_read": 0.075, "cache_write": 0.0},
    {"provider_id": "openai", "model_id": "o1", "display_name": "OpenAI o1 Reasoning", "context_window": 200000, "in_cost": 15.00, "out_cost": 60.00, "cache_read": 7.50, "cache_write": 0.0},
    {"provider_id": "openai", "model_id": "o3-mini", "display_name": "OpenAI o3-mini", "context_window": 200000, "in_cost": 1.10, "out_cost": 4.40, "cache_read": 0.55, "cache_write": 0.0},
    # Google Gemini
    {"provider_id": "gemini", "model_id": "gemini-1.5-pro", "display_name": "Gemini 1.5 Pro", "context_window": 2000000, "in_cost": 1.25, "out_cost": 5.00, "cache_read": 0.3125, "cache_write": 0.0},
    {"provider_id": "gemini", "model_id": "gemini-2.0-flash", "display_name": "Gemini 2.0 Flash", "context_window": 1000000, "in_cost": 0.10, "out_cost": 0.40, "cache_read": 0.025, "cache_write": 0.0},
    # Antigravity
    {"provider_id": "antigravity", "model_id": "gemini-3.8-flash", "display_name": "Antigravity Assistant (Gemini 3.8 Flash)", "context_window": 1000000, "in_cost": 0.10, "out_cost": 0.40, "cache_read": 0.025, "cache_write": 0.0},
    # Cursor
    {"provider_id": "cursor", "model_id": "cursor-fast", "display_name": "Cursor Fast (Claude 3.5 Sonnet)", "context_window": 200000, "in_cost": 3.00, "out_cost": 15.00, "cache_read": 0.30, "cache_write": 0.0},
    # GitHub Copilot
    {"provider_id": "github_copilot", "model_id": "copilot-workspace", "display_name": "Copilot Workspace / Chat", "context_window": 128000, "in_cost": 0.0, "out_cost": 0.0, "cache_read": 0.0, "cache_write": 0.0},
    # Custom
    {"provider_id": "custom", "model_id": "deepseek-v3", "display_name": "DeepSeek V3", "context_window": 64000, "in_cost": 0.14, "out_cost": 0.28, "cache_read": 0.014, "cache_write": 0.0}
]

DEFAULT_PROJECTS = [
    {"name": "DOD Inspection System", "description": "High-precision automated defense and inspection pipeline.", "color": "#2563EB", "budget": 150.0},
    {"name": "CementVision", "description": "Industrial computer vision for manufacturing quality monitoring.", "color": "#059669", "budget": 100.0},
    {"name": "Python Automation", "description": "Background scripts, scheduler tasks and utility tools.", "color": "#D97706", "budget": 50.0},
    {"name": "Personal Projects", "description": "Exploratory AI engineering, tools and research.", "color": "#8B5CF6", "budget": 75.0}
]

async def _seed_user_workspace(db, user_id: str, now: datetime, seed_tag: str):
    """Ensure a demo user has initial projects, budget, sessions, and sample records if empty."""
    project_map = {}
    for proj in DEFAULT_PROJECTS:
        existing = await db.projects.find_one({"user_id": user_id, "name": proj["name"]})
        if not existing:
            pr_id = str(uuid.uuid4())
            pr_doc = {
                "_id": pr_id,
                "user_id": user_id,
                "name": proj["name"],
                "description": proj["description"],
                "color": proj["color"],
                "monthly_budget_usd": proj["budget"],
                "monthly_token_cap": int(proj["budget"] * 250000),
                "is_active": True,
                "created_at": now,
                "updated_at": now
            }
            await db.projects.insert_one(pr_doc)
            project_map[proj["name"]] = pr_id
        else:
            project_map[proj["name"]] = existing["_id"]

    existing_budget = await db.budgets.find_one({"user_id": user_id})
    if not existing_budget:
        b_doc = {
            "_id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": "Global Monthly AI Limit",
            "scope": "GLOBAL",
            "target_id": None,
            "period": "MONTHLY",
            "spending_limit_usd": 250.0,
            "token_limit": 50000000,
            "threshold_percent": 80,
            "notify_email": False,
            "notify_in_app": True,
            "is_active": True,
            "created_at": now
        }
        await db.budgets.insert_one(b_doc)

    record_count = await db.usage_records.count_documents({"user_id": user_id})
    if record_count == 0:
        seed_records = []
        project_ids = list(project_map.values())

        for day_offset in range(30, -1, -1):
            date_base = now - timedelta(days=day_offset)
            for sess_idx in range(random.randint(1, 3)):
                sess_time = date_base.replace(hour=random.randint(9, 21), minute=random.randint(0, 59))
                chosen_model = random.choice(DEFAULT_MODELS)
                p_id = chosen_model["provider_id"]
                m_id = chosen_model["model_id"]
                proj_id = random.choice(project_ids)
                s_id = str(uuid.uuid4())

                in_tok = random.randint(800, 15000)
                out_tok = random.randint(300, 4000)
                cached_tok = int(in_tok * 0.4) if chosen_model["cache_read"] > 0 and random.random() > 0.4 else 0

                cost = (
                    (in_tok / 1e6 * chosen_model["in_cost"])
                    + (out_tok / 1e6 * chosen_model["out_cost"])
                    + (cached_tok / 1e6 * chosen_model["cache_read"])
                )

                sess_doc = {
                    "_id": s_id,
                    "user_id": user_id,
                    "title": f"Dev Session: {chosen_model['display_name']}",
                    "provider_id": p_id,
                    "model_id": m_id,
                    "project_id": proj_id,
                    "start_time": sess_time,
                    "end_time": sess_time + timedelta(minutes=random.randint(5, 45)),
                    "duration_seconds": random.randint(300, 2700),
                    "input_tokens": in_tok,
                    "output_tokens": out_tok,
                    "cached_tokens": cached_tok,
                    "total_tokens": in_tok + out_tok + cached_tok,
                    "estimated_cost": round(cost, 5),
                    "request_count": random.randint(1, 6),
                    "data_source": "LOG_PARSER" if p_id in ["antigravity", "anthropic"] else "CSV_IMPORT",
                    "notes": "Sample initial session for verification",
                    "created_at": sess_time
                }
                await db.ai_sessions.insert_one(sess_doc)

                seed_records.append({
                    "_id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "provider_id": p_id,
                    "model_id": m_id,
                    "project_id": proj_id,
                    "session_id": s_id,
                    "timestamp": sess_time,
                    "input_tokens": in_tok,
                    "output_tokens": out_tok,
                    "cached_input_tokens": cached_tok,
                    "cache_creation_tokens": 0,
                    "total_tokens": in_tok + out_tok + cached_tok,
                    "calculated_cost": round(cost, 5),
                    "billed_cost": round(cost, 5),
                    "data_source": "LOG_PARSER" if p_id in ["antigravity", "anthropic"] else "CSV_IMPORT",
                    "authenticity": AuthenticityType.ACTUAL.value,
                    "notes": "Verified initial seed record",
                    "raw_payload_hash": f"seed_{seed_tag}_{user_id}_{day_offset}_{sess_idx}_{s_id}"
                })

        if seed_records:
            await db.usage_records.insert_many(seed_records)


async def seed_initial_database():
    db = get_database()
    
    # 1. AI Providers
    for p in DEFAULT_PROVIDERS:
        await db.ai_providers.update_one(
            {"_id": p["_id"]},
            {"$set": {**p, "created_at": datetime.utcnow()}},
            upsert=True
        )
        
    # 2. AI Models and Pricing History
    now = datetime.utcnow()
    for m in DEFAULT_MODELS:
        m_id = m["model_id"]
        p_id = m["provider_id"]
        
        await db.ai_models.update_one(
            {"provider_id": p_id, "model_id": m_id},
            {"$set": {
                "provider_id": p_id,
                "model_id": m_id,
                "display_name": m["display_name"],
                "context_window": m["context_window"],
                "is_active": True,
                "created_at": now
            }},
            upsert=True
        )
        
        # Ensure pricing entry
        existing_price = await db.pricing_history.find_one({"model_id": m_id, "effective_to": None})
        if not existing_price:
            price_doc = {
                "_id": str(uuid.uuid4()),
                "provider_id": p_id,
                "model_id": m_id,
                "input_cost_per_m": m["in_cost"],
                "output_cost_per_m": m["out_cost"],
                "cached_read_cost_per_m": m["cache_read"],
                "cached_write_cost_per_m": m["cache_write"],
                "effective_from": now - timedelta(days=90),
                "effective_to": None,
                "notes": "Official provider standard rate",
                "created_at": now
            }
            await db.pricing_history.insert_one(price_doc)

    # 3. Create default admin user if not exists
    default_admin = await db.users.find_one({"username": "admin"})
    if not default_admin:
        admin_id = str(uuid.uuid4())
        admin_doc = {
            "_id": admin_id,
            "email": "admin@example.com",
            "username": "admin",
            "full_name": "Senior AI Architect",
            "hashed_password": hash_password("admin123"),
            "timezone": "UTC",
            "currency": "USD",
            "theme": "dark",
            "is_active": True,
            "is_admin": True,
            "created_at": now,
            "updated_at": now
        }
        await db.users.insert_one(admin_doc)
        default_admin = admin_doc

    # Create standard user if not exists
    default_user = await db.users.find_one({"username": "user"})
    if not default_user:
        user_id = str(uuid.uuid4())
        user_doc = {
            "_id": user_id,
            "email": "user@example.com",
            "username": "user",
            "full_name": "AI Software Engineer",
            "hashed_password": hash_password("user123"),
            "timezone": "UTC",
            "currency": "USD",
            "theme": "dark",
            "is_active": True,
            "is_admin": False,
            "created_at": now,
            "updated_at": now
        }
        await db.users.insert_one(user_doc)
        default_user = user_doc

    # 4. Seed Default Workspaces & Sample Data for both Admin and Standard User
    await _seed_user_workspace(db, default_admin["_id"], now, "admin")
    await _seed_user_workspace(db, default_user["_id"], now, "user")
