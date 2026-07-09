from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional


class UserSignup(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(..., min_length=6)
    confirm_password: str
    role: Optional[str] = "team"  # "admin" or "team"
    admin_registration_code: Optional[str] = None

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, confirm_password, info):
        password = info.data.get("password")

        if password != confirm_password:
            raise ValueError("Passwords do not match")

        return confirm_password

    @field_validator("role")
    @classmethod
    def validate_role(cls, role):
        if role not in ["admin", "team"]:
            raise ValueError("Role must be 'admin' or 'team'")
        return role


class UserSignin(BaseModel):
    email: EmailStr
    password: str    


class UserResponse(BaseModel):
    id: str
    username: str
    email: EmailStr
    role: str
    is_admin: bool
    is_active: bool

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    role: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(..., min_length=6)
    confirm_password: str

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, confirm_password, info):
        password = info.data.get("password")

        if password != confirm_password:
            raise ValueError("Passwords do not match")

        return confirm_password


class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=30)
    email: Optional[EmailStr] = None
    role: Optional[str] = None

    @field_validator("role")
    @classmethod
    def validate_role(cls, role):
        if role is not None and role not in ["admin", "team"]:
            raise ValueError("Role must be 'admin' or 'team'")
        return role
