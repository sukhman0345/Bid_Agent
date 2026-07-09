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