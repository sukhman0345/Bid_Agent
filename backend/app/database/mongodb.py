from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os
import logging

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017/")
DATABASE_NAME = os.getenv("DATABASE_NAME", "bid_agent")

# Set serverSelectionTimeoutMS=3000 to timeout fast if MongoDB is not running
client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=3000)

# select database
db = client[DATABASE_NAME]

async def seed_admin():
    from app.utils.security import get_password_hash
    
    admin_email = os.getenv("ADMIN_EMAIL", "admin@bidagent.com")
    admin_password = os.getenv("ADMIN_PASSWORD", "admin123")
    admin_username = os.getenv("ADMIN_USERNAME", "admin")
    
    users_collection = db["users"]
    
    # Check if there is any user with admin role
    admin = await users_collection.find_one({"role": "admin"})
    if not admin:
        # Check if the email already exists
        existing_email = await users_collection.find_one({"email": admin_email})
        if not existing_email:
            hashed_pwd = get_password_hash(admin_password)
            admin_user = {
                "username": admin_username,
                "email": admin_email,
                "password": hashed_pwd,
                "role": "admin",
                "is_admin": True,
                "is_active": True
            }
            await users_collection.insert_one(admin_user)
            print(f"[*] Default admin user seeded with email: {admin_email}")
        else:
            # Upgrade existing email to admin role
            await users_collection.update_one(
                {"email": admin_email},
                {"$set": {"role": "admin", "is_admin": True, "is_active": True}}
            )
            print(f"[*] Existing user {admin_email} updated/upgraded to admin role.")
    else:
        print("[*] Admin user already exists in database.")


async def seed_ai_provider_configs():
    from app.utils.encryption import encrypt_api_key
    from datetime import datetime, timezone
    
    collection = db["ai_provider_configs"]
    count = await collection.count_documents({})
    if count == 0:
        print("[*] Seeding default AI provider configurations...")
        now = datetime.now(timezone.utc)
        
        # Check if there is a GROQ_API_KEY or other keys in env to seed with
        env_groq_key = os.getenv("GROQ_API_KEY")
        encrypted_groq_key = encrypt_api_key(env_groq_key) if env_groq_key else ""
        
        env_openai_key = os.getenv("OPENAI_API_KEY")
        encrypted_openai_key = encrypt_api_key(env_openai_key) if env_openai_key else ""
        
        env_gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        encrypted_gemini_key = encrypt_api_key(env_gemini_key) if env_gemini_key else ""
        
        default_configs = [
            # Groq
            {
                "provider_name": "Groq",
                "model_name": "Llama 3.3 70B Versatile",
                "model_id": "llama-3.3-70b-versatile",
                "api_key": encrypted_groq_key,
                "is_active": True,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "Groq",
                "model_name": "Llama 3.1 8B Instant",
                "model_id": "llama-3.1-8b-instant",
                "api_key": encrypted_groq_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "Groq",
                "model_name": "DeepSeek R1 Distill Llama 70B",
                "model_id": "deepseek-r1-distill-llama-70b",
                "api_key": encrypted_groq_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            # OpenAI
            {
                "provider_name": "OpenAI",
                "model_name": "GPT-4o",
                "model_id": "gpt-4o",
                "api_key": encrypted_openai_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "OpenAI",
                "model_name": "GPT-4o Mini",
                "model_id": "gpt-4o-mini",
                "api_key": encrypted_openai_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "OpenAI",
                "model_name": "GPT-4 Turbo",
                "model_id": "gpt-4-turbo",
                "api_key": encrypted_openai_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "OpenAI",
                "model_name": "GPT-3.5 Turbo",
                "model_id": "gpt-3.5-turbo",
                "api_key": encrypted_openai_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            # Gemini
            {
                "provider_name": "Gemini",
                "model_name": "Gemini 1.5 Pro",
                "model_id": "gemini-1.5-pro",
                "api_key": encrypted_gemini_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "Gemini",
                "model_name": "Gemini 1.5 Flash",
                "model_id": "gemini-1.5-flash",
                "api_key": encrypted_gemini_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "Gemini",
                "model_name": "Gemini 2.0 Flash Exp",
                "model_id": "gemini-2.0-flash-exp",
                "api_key": encrypted_gemini_key,
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            # DeepSeek
            {
                "provider_name": "DeepSeek",
                "model_name": "DeepSeek Chat (V3)",
                "model_id": "deepseek-chat",
                "api_key": "",
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "DeepSeek",
                "model_name": "DeepSeek Reasoner (R1)",
                "model_id": "deepseek-reasoner",
                "api_key": "",
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            # Anthropic
            {
                "provider_name": "Anthropic",
                "model_name": "Claude 3.5 Sonnet",
                "model_id": "claude-3-5-sonnet-latest",
                "api_key": "",
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "Anthropic",
                "model_name": "Claude 3.5 Haiku",
                "model_id": "claude-3-5-haiku-latest",
                "api_key": "",
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            },
            {
                "provider_name": "Anthropic",
                "model_name": "Claude 3 Opus",
                "model_id": "claude-3-opus-latest",
                "api_key": "",
                "is_active": False,
                "is_custom": False,
                "created_at": now,
                "updated_at": now
            }
        ]
        await collection.insert_many(default_configs)
        print(f"[*] Seeded {len(default_configs)} AI provider configurations successfully.")
    else:
        print("[*] AI provider configurations already present in database. Skipping seeding.")