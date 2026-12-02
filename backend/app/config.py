from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "AI Usage Intelligence"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    
    # Security
    SECRET_KEY: str = "ai_usage_intelligence_secret_key_super_secure_2026_dev"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    FERNET_KEY: str = "D9o3sYJt8P0eG8mZg5Q2bX4x1K7sW9vL3cR6aT0uM2k="
    
    # MongoDB
    MONGODB_URL: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "ai_usage_intelligence"
    
    # Application Defaults
    TIMEZONE: str = "UTC"
    DEFAULT_CURRENCY: str = "USD"
    SYNC_INTERVAL_MINUTES: int = 60
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
