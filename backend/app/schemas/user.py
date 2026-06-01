from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class UsersListResponse(BaseModel):
    success: bool = True
    count: int
    data: list[UserResponse]
