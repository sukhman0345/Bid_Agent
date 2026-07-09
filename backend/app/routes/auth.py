from fastapi import APIRouter, Depends, status
from app.schemas.user_schema import (
    UserSignup,
    UserSignin,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserResponse,
    TokenResponse,
    RefreshTokenRequest,
)
from app.services.auth_service import (
    signup_user,
    signin_user,
    refresh_access_token_service,
    forgot_password_service,
    reset_password_service,
)
from app.utils.auth_helper import get_current_user, require_role

router = APIRouter(tags=["Authentication"])


@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def signup(user: UserSignup):
    return await signup_user(user)


@router.post("/signin", response_model=TokenResponse)
async def signin(user: UserSignin):
    return await signin_user(user)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(request: RefreshTokenRequest):
    return await refresh_access_token_service(request.refresh_token)


@router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    return await forgot_password_service(request.email)


@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    return await reset_password_service(request)


# Protected route to get current user details (Both admin and team can access)
@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user


# Protected route only for Admins (demonstrating admin level credentials)
@router.get("/admin-only")
async def admin_only_endpoint(current_user: dict = Depends(require_role(["admin"]))):
    return {
        "message": "Welcome, Admin! You have access to this privileged area.",
        "admin_user": current_user
    }


# Protected route for Team and Admin (demonstrating team level access)
@router.get("/team-only")
async def team_only_endpoint(current_user: dict = Depends(require_role(["admin", "team"]))):
    return {
        "message": "Welcome to the team area!",
        "user": current_user
    }