import pytest
from app.auth.security import hash_password, verify_password, encrypt_secret, decrypt_secret, mask_secret
from app.auth.jwt import create_access_token, decode_access_token
from datetime import timedelta

def test_password_hashing():
    pw = "SuperSecretPassword123!"
    hashed = hash_password(pw)
    assert hashed != pw
    assert verify_password(pw, hashed) is True
    assert verify_password("WrongPassword", hashed) is False

def test_credential_encryption():
    key = "sk-ant-api03-abcdef1234567890-test"
    encrypted = encrypt_secret(key)
    assert encrypted != key
    decrypted = decrypt_secret(encrypted)
    assert decrypted == key
    
    masked = mask_secret(key)
    assert masked.startswith("sk-")
    assert masked.endswith("test")

def test_jwt_token_creation_and_decoding():
    payload = {"sub": "user-uuid-123", "username": "dhruv"}
    token = create_access_token(payload, expires_delta=timedelta(hours=1))
    assert isinstance(token, str)
    decoded = decode_access_token(token)
    assert decoded is not None
    assert decoded["sub"] == "user-uuid-123"
    assert decoded["username"] == "dhruv"
