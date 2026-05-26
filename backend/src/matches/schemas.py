from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class MatchCreate(BaseModel):
    player1_id: UUID
    player2_id: UUID
    winner_id: UUID | None
    p1_score: int
    p2_score: int


class MatchResponse(BaseModel):
    player1_id: UUID
    player2_id: UUID
    winner_id: UUID
    p1_score: int
    p2_score: int
    started_at: datetime
    finished_at: datetime

    model_config = ConfigDict(from_attributes=True)
