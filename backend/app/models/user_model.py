from pydantic import BaseModel, EmailStr
from typing import Optional


class UserModel(BaseModel):
    id: Optional[str] = None
    username: str
    email: EmailStr
    password: str
    role: str = "team"  # "admin" or "team"
    is_admin: bool = False  # Keep for compatibility, can be synchronized with role