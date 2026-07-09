from fastapi import HTTPException, status
from app.database.mongodb import db
from app.services.auth_service import serialize_user
from app.schemas.user_schema import UserUpdate
from bson import ObjectId

async def get_all_users() -> list[dict]:
    users_collection = db["users"]
    cursor = users_collection.find()
    users = await cursor.to_list(length=1000)
    return [serialize_user(user) for user in users]

async def get_user_by_id(user_id: str) -> dict:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    users_collection = db["users"]
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return serialize_user(user)

async def update_user_by_id(user_id: str, update_data: UserUpdate) -> dict:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    users_collection = db["users"]
    
    # Prepare update fields
    update_dict = {}
    data_dict = update_data.model_dump(exclude_unset=True)
    
    if "username" in data_dict:
        existing_username = await users_collection.find_one({
            "username": data_dict["username"],
            "_id": {"$ne": ObjectId(user_id)}
        })
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
        update_dict["username"] = data_dict["username"]
        
    if "email" in data_dict:
        existing_email = await users_collection.find_one({
            "email": data_dict["email"],
            "_id": {"$ne": ObjectId(user_id)}
        })
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered by another user"
            )
        update_dict["email"] = data_dict["email"]
        
    if "role" in data_dict:
        update_dict["role"] = data_dict["role"]
        update_dict["is_admin"] = data_dict["role"] == "admin"
        
    if not update_dict:
        return await get_user_by_id(user_id)
        
    result = await users_collection.find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": update_dict},
        return_document=True
    )
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return serialize_user(result)

async def activate_user_by_id(user_id: str) -> dict:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    users_collection = db["users"]
    result = await users_collection.find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_active": True}},
        return_document=True
    )
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return serialize_user(result)

async def deactivate_user_by_id(user_id: str, current_user_id: str) -> dict:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    if user_id == current_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admins cannot deactivate their own accounts"
        )
    users_collection = db["users"]
    result = await users_collection.find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_active": False}},
        return_document=True
    )
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return serialize_user(result)

async def delete_user_by_id(user_id: str, current_user_id: str) -> dict:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    if user_id == current_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admins cannot delete their own accounts"
        )
    users_collection = db["users"]
    result = await users_collection.find_one_and_delete({"_id": ObjectId(user_id)})
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return {"message": "User deleted successfully", "user_id": user_id}
