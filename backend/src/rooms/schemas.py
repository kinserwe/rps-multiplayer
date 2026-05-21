from typing import Literal, Annotated
from uuid import UUID

from pydantic import BaseModel, Field

from src.utils import to_uuid

Move = Literal["rock", "paper", "scissors"]


class MoveEvent(BaseModel):
    event_type: Literal["move"]
    move: Move
    player_id: UUID


class DisconnectEvent(BaseModel):
    event_type: Literal["disconnect"]


class ChatEvent(BaseModel):
    event_type: Literal["chat"]
    message: str


IncomingEvent = Annotated[
    MoveEvent | DisconnectEvent | ChatEvent,
    Field(discriminator="event_type"),
]


class PlayerJoinEvent(BaseModel):
    type: Literal["player_joined"] = "player_joined"
    player_id: UUID
    room_state: Literal["waiting", "ready"]
    current_round: int = 1
    p1_score: int = 0
    p2_score: int = 0


class RoundStartEvent(BaseModel):
    type: Literal["round_start"] = "round_start"
    round: int = 1
    p1_score: int = 0
    p2_score: int = 0


class MoveAckEvent(BaseModel):
    type: Literal["move_ack"] = "move_ack"


class RoundResultEvent(BaseModel):
    type: Literal["round_result"] = "round_result"
    winner: UUID | None = None
    p1_choice: Move
    p2_choice: Move
    p1_score: int
    p2_score: int
    round: int


class GameFinishedEvent(BaseModel):
    type: Literal["game_finished"] = "game_finished"
    winner: UUID | None = None
    p1_score: int
    p2_score: int


class ChatMessage(BaseModel):
    type: Literal["chat"] = "chat"
    message: str


class Room(BaseModel):
    id: UUID
    player1: UUID | None = None
    player2: UUID | None = None

    @classmethod
    def from_dict(cls, room_id: UUID, data: dict[str, str]) -> "Room":
        return cls(
            id=room_id,
            player1=to_uuid(data.get("player1")),
            player2=to_uuid(data.get("player2")),
        )
