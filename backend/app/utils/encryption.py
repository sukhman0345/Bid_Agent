import base64
import hashlib
from cryptography.fernet import Fernet
from app.utils.security import SECRET_KEY

# Derive a Fernet key (32 bytes url-safe base64) from the SECRET_KEY
_fernet_key = base64.urlsafe_b64encode(hashlib.sha256(SECRET_KEY.encode()).digest())
_cipher = Fernet(_fernet_key)


def encrypt_api_key(api_key: str) -> str:
    """
    Encrypts an API key string using Fernet (AES-128 in CBC mode) and returns a base64 ciphertext.
    """
    if not api_key:
        return ""
    encrypted_bytes = _cipher.encrypt(api_key.strip().encode('utf-8'))
    return encrypted_bytes.decode('utf-8')


def decrypt_api_key(encrypted_api_key: str) -> str:
    """
    Decrypts an encrypted API key base64 string and returns the plaintext.
    """
    if not encrypted_api_key:
        return ""
    decrypted_bytes = _cipher.decrypt(encrypted_api_key.strip().encode('utf-8'))
    return decrypted_bytes.decode('utf-8')
