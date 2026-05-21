from dataclasses import dataclass
from enum import Enum
from uuid import UUID

from src.rooms.schemas import Move
from src.utils import to_uuid


class GameState(str, Enum):
    WAITING_FOR_PLAYERS = "waiting_for_players"
    READY = "ready"
    ROUND_START = "round_start"
    ROUND_RESULT = "round_result"
    FINISHED = "finished"


@dataclass
class RoomFSM:
    room_id: UUID
    player1: UUID | None = None
    player2: UUID | None = None

    p1_choice: Move | None = None
    p2_choice: Move | None = None

    p1_score: int = 0
    p2_score: int = 0

    state: GameState = GameState.WAITING_FOR_PLAYERS
    round: int = 1

    def add_player(self, player_id: UUID) -> None:
        if not self.player1:
            self.player1 = player_id
        elif not self.player2 and self.player1 != player_id:
            self.player2 = player_id

        if self.player1 and self.player2:
            self.state = GameState.READY

    def start_round(self) -> None:
        if self.state != GameState.READY:
            return

        self.p1_choice = None
        self.p2_choice = None

        self.state = GameState.ROUND_START

    def make_move(self, player_id: UUID, move: Move):
        if self.state != GameState.ROUND_START:
            return None

        if player_id == self.player1:
            self.p1_choice = move
        elif player_id == self.player2:
            self.p2_choice = move

        if self.p1_choice and self.p2_choice:
            self.state = GameState.ROUND_RESULT

    def resolve_round(self) -> UUID | None:
        if self.state != GameState.ROUND_RESULT:
            return None

        p1, p2 = self.p1_choice, self.p2_choice

        if p1 == p2:
            winner = None

        elif (
            (p1 == "rock" and p2 == "scissors")
            or (p1 == "paper" and p2 == "rock")
            or (p1 == "scissors" and p2 == "paper")
        ):
            winner = self.player1
            self.p1_score += 1
        else:
            winner = self.player2
            self.p2_score += 1

        self.round += 1

        if self.p1_score >= 3 or self.p2_score >= 3:
            self.state = GameState.FINISHED
        else:
            self.state = GameState.READY

        return winner

    def to_dict(self) -> dict:
        return {
            "room_id": str(self.room_id),
            "player1": str(self.player1) if self.player1 else None,
            "player2": str(self.player2) if self.player2 else None,
            "p1_score": self.p1_score,
            "p2_score": self.p2_score,
            "state": self.state,
            "round": self.round,
            "p1": self.p1_choice,
            "p2": self.p2_choice,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "RoomFSM":
        return cls(
            room_id=to_uuid(data.get("room_id")),
            player1=to_uuid(data.get("player1")),
            player2=to_uuid(data.get("player2")),
            p1_choice=data.get("p1") if data.get("p1") else None,
            p2_choice=data.get("p2") if data.get("p2") else None,
            p1_score=int(data.get("p1_score")) if data.get("p1_score") else 0,
            p2_score=int(data.get("p2_score")) if data.get("p2_score") else 0,
            state=GameState(data.get("state"))
            if data.get("state")
            else GameState.WAITING_FOR_PLAYERS,
            round=int(data.get("round")) if data.get("round") else 1,
        )
