from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict


class PlayerCreate(BaseModel):
    username: str = Field(max_length=255)
    password_hash: str


class PlayerResponse(BaseModel):
    id: UUID
    username: str
    created_at: datetime
    elo: int
    peak_elo: int

    model_config = ConfigDict(from_attributes=True)
