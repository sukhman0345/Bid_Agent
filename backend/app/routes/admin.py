from fastapi import APIRouter, Depends, status
from app.schemas.user_schema import UserResponse, UserUpdate
from app.utils.auth_helper import require_role
from app.services.admin_service import (
    get_all_users,
    get_user_by_id,
    update_user_by_id,
    activate_user_by_id,
    deactivate_user_by_id,
    delete_user_by_id,
)

router = APIRouter(
    prefix="/admin/users",
    tags=["Admin User Management"],
    dependencies=[Depends(require_role(["admin"]))]
)


@router.get("", response_model=list[UserResponse])
async def read_all_users():
    """Retrieve all registered users (Admin only)."""
    return await get_all_users()


@router.get("/{user_id}", response_model=UserResponse)
async def read_user(user_id: str):
    """Retrieve details of a specific user (Admin only)."""
    return await get_user_by_id(user_id)


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, update_data: UserUpdate):
    """Update user information (Admin only)."""
    return await update_user_by_id(user_id, update_data)


@router.patch("/{user_id}/activate", response_model=UserResponse)
async def activate_user(user_id: str):
    """Activate a user account (Admin only)."""
    return await activate_user_by_id(user_id)


@router.patch("/{user_id}/deactivate", response_model=UserResponse)
async def deactivate_user(user_id: str, current_user: dict = Depends(require_role(["admin"]))):
    """Deactivate a user account (Admin only)."""
    return await deactivate_user_by_id(user_id, current_user["id"])


@router.delete("/{user_id}", status_code=status.HTTP_200_OK)
async def delete_user(user_id: str, current_user: dict = Depends(require_role(["admin"]))):
    """Permanently delete a user account (Admin only)."""
    return await delete_user_by_id(user_id, current_user["id"])
