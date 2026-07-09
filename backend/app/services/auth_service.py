from fastapi import HTTPException, status
from app.database.mongodb import db
from app.schemas.user_schema import UserSignup, UserSignin, ResetPasswordRequest
from app.utils.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    verify_refresh_token,
    create_reset_token,
    verify_reset_token,
)
from bson import ObjectId


def serialize_user(user) -> dict:
    return {
        "id": str(user["_id"]),
        "username": user["username"],
        "email": user["email"],
        "role": user.get("role", "team"),
        "is_admin": user.get("is_admin", user.get("role") == "admin"),
        "is_active": user.get("is_active", True)
    }


async def signup_user(user_data: UserSignup):
    users_collection = db["users"]
    
    # Check admin registration code if role is admin
    if user_data.role == "admin":
        import os
        expected_code = os.getenv("ADMIN_REGISTRATION_CODE")
        if not expected_code:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Admin registration is currently misconfigured on the server."
            )
        if user_data.admin_registration_code != expected_code:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid Admin Registration Code."
            )
            
    # Check if email is already registered
    existing_user = await users_collection.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if username is already taken
    existing_username = await users_collection.find_one({"username": user_data.username})
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Hash the password
    hashed_password = get_password_hash(user_data.password)
    
    # Create user document
    role = user_data.role or "team"
    user_doc = {
        "username": user_data.username,
        "email": user_data.email,
        "password": hashed_password,
        "role": role,
        "is_admin": role == "admin",
        "is_active": True
    }
    
    result = await users_collection.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    
    return serialize_user(user_doc)


async def signin_user(user_data: UserSignin):
    users_collection = db["users"]
    
    # Find user by email
    user = await users_collection.find_one({"email": user_data.email})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not verify_password(user_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Check if user is active
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact an admin."
        )
    
    # Generate tokens
    user_role = user.get("role", "team")
    token_data = {
        "sub": str(user["_id"]),
        "email": user["email"],
        "role": user_role
    }
    access_token = create_access_token(data=token_data)
    refresh_token = create_refresh_token(data={"sub": str(user["_id"])})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user_role
    }


async def refresh_access_token_service(refresh_token: str):
    payload = verify_refresh_token(refresh_token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token"
        )
    
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token payload"
        )
        
    users_collection = db["users"]
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
        
    user_role = user.get("role", "team")
    token_data = {
        "sub": str(user["_id"]),
        "email": user["email"],
        "role": user_role
    }
    new_access_token = create_access_token(data=token_data)
    new_refresh_token = create_refresh_token(data={"sub": str(user["_id"])})
    
    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "role": user_role
    }


async def forgot_password_service(email: str):
    users_collection = db["users"]
    user = await users_collection.find_one({"email": email})
    
    if not user:
        # Return generic success response for security to avoid account enumeration,
        # but also return a helpful message
        return {
            "message": "If this email is registered, a password reset link/token has been generated.",
            "dev_info": "User not found"
        }
    
    # Generate reset token
    reset_token = create_reset_token(email)
    
    # Print reset token for development log
    print(f"\n[DEVELOPMENT] PASSWORD RESET TOKEN FOR {email}: {reset_token}\n")
    
    return {
        "message": "If this email is registered, a password reset link/token has been generated.",
        "dev_info": {
            "reset_token": reset_token,
            "instruction": "Use this token to call the reset-password endpoint"
        }
    }


async def reset_password_service(request_data: ResetPasswordRequest):
    email = verify_reset_token(request_data.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    users_collection = db["users"]
    user = await users_collection.find_one({"email": email})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Hash new password
    hashed_password = get_password_hash(request_data.password)
    
    # Update password
    await users_collection.update_one(
        {"email": email},
        {"$set": {"password": hashed_password}}
    )
    
    return {"message": "Password reset successful"}
