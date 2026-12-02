import bcrypt
from cryptography.fernet import Fernet
from app.config import settings

# Initialize Fernet cipher for secure API key storage
_fernet = Fernet(settings.FERNET_KEY.encode() if len(settings.FERNET_KEY) == 44 else Fernet.generate_key())

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def encrypt_secret(secret_text: str) -> str:
    """Encrypt sensitive credentials such as API keys before storing in MongoDB."""
    if not secret_text:
        return ""
    return _fernet.encrypt(secret_text.encode("utf-8")).decode("utf-8")

def decrypt_secret(encrypted_text: str) -> str:
    """Decrypt stored API keys for backend sync requests."""
    if not encrypted_text:
        return ""
    try:
        return _fernet.decrypt(encrypted_text.encode("utf-8")).decode("utf-8")
    except Exception:
        return ""

def mask_secret(secret_text: str) -> str:
    """Mask API key for safe frontend display (e.g. sk-...9f8a)."""
    if not secret_text or len(secret_text) < 8:
        return "********"
    return f"{secret_text[:3]}...{secret_text[-4:]}"
