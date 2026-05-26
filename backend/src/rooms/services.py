from uuid import UUID, uuid4
from starlette.requests import HTTPConnection
from pydantic import TypeAdapter
from fastapi import Depends

from redis.asyncio import Redis

from src.matches.schemas import MatchCreate
from src.matches.services import MatchService, get_match_service
from src.rooms.broadcaster import RoomBroadcaster
from src.rooms.fsm import RoomFSM, GameState
from src.rooms.schemas import (
    Room,
    MoveEvent,
    DisconnectEvent,
    ChatEvent,
    IncomingEvent,
    RoundResultEvent,
    GameFinishedEvent,
    ChatMessage,
    RoundStartEvent,
    PlayerJoinEvent,
)
from src.utils import omit_none


_adapter = TypeAdapter(IncomingEvent)


class RoomService:
    def __init__(
        self, redis: Redis, broadcaster: RoomBroadcaster, match_service: MatchService
    ):
        self.redis = redis
        self.broadcaster = broadcaster
        self.match_service = match_service

    async def _load_fsm(self, room_id: UUID) -> RoomFSM | None:
        room_key = f"room:{room_id}"
        fsm_data = await self.redis.hgetall(room_key)
        if not fsm_data:
            return None
        return RoomFSM.from_dict(fsm_data)

    async def _save_fsm(self, room_id: UUID, fsm: RoomFSM) -> None:
        room_key = f"room:{room_id}"
        await self.redis.hset(room_key, mapping=omit_none(fsm.to_dict()))
        await self.redis.expire(room_key, 1200)

    async def create_room(self) -> Room:
        room_id = uuid4()
        room_key = str(room_id)
        fsm = RoomFSM(room_id)
        await self.redis.hset(f"room:{room_key}", mapping=omit_none(fsm.to_dict()))
        await self.redis.expire(f"room:{room_key}", 1200)
        await self.redis.sadd("rooms", room_key)
        return Room(id=room_id, player1=None, player2=None)

    async def list_rooms(self) -> list[Room]:
        room_ids = await self.redis.smembers("rooms")

        rooms: list[Room] = []

        for room_id in room_ids:
            data = await self.redis.hgetall(f"room:{room_id}")

            if not data:
                continue

            rooms.append(Room.from_dict(UUID(room_id), data))

        return rooms

    async def delete_room(self, room_id: UUID) -> None:
        room_key = str(room_id)
        await self.redis.srem("rooms", room_key)
        await self.redis.delete(f"room:{room_key}")

    async def leave_room(self, room_id: UUID) -> None:
        fsm = await self._load_fsm(room_id)
        if fsm is None or fsm.state == GameState.FINISHED:
            return
        await self.delete_room(room_id)

    async def join_room(self, room_id: UUID, player_id: UUID) -> None:
        fsm = await self._load_fsm(room_id)

        if fsm is None:
            raise ValueError(f"Room {room_id} not found")

        fsm.add_player(player_id)

        join_event = PlayerJoinEvent(
            player_id=player_id,
            room_state="ready" if fsm.state == GameState.READY else "waiting",
            current_round=fsm.round,
            p1_score=fsm.p1_score,
            p2_score=fsm.p2_score,
        )
        await self.broadcaster.broadcast(room_id, join_event.model_dump(mode="json"))

        if fsm.state == GameState.READY:
            fsm.start_round()
            round_start_event = RoundStartEvent(
                p1_score=fsm.p1_score,
                p2_score=fsm.p2_score,
                round=fsm.round,
            )
            await self.broadcaster.broadcast(
                room_id, round_start_event.model_dump(mode="json")
            )

        await self._save_fsm(room_id, fsm)

    async def handle_move(
        self, room_id: UUID, player_id: UUID, move_event: MoveEvent
    ) -> None:
        room_key = f"room:{room_id}"

        fsm = await self._load_fsm(room_id)

        if fsm is None:
            raise ValueError(f"Room {room_id} not found")

        fsm.make_move(player_id, move_event.move)

        winner: UUID | None = None

        if fsm.state == GameState.ROUND_RESULT:
            winner = fsm.resolve_round()
            assert fsm.p1_choice is not None and fsm.p2_choice is not None
            result_event = RoundResultEvent(
                p1_choice=fsm.p1_choice,
                p2_choice=fsm.p2_choice,
                p1_score=fsm.p1_score,
                p2_score=fsm.p2_score,
                round=fsm.round,
                winner=winner,
            )
            await self.broadcaster.broadcast(
                room_id, result_event.model_dump(mode="json")
            )

        if fsm.state == GameState.READY:
            fsm.start_round()
            await self.redis.hdel(room_key, "p1", "p2")
            round_start_event = RoundStartEvent(
                p1_score=fsm.p1_score,
                p2_score=fsm.p2_score,
                round=fsm.round,
            )
            await self.broadcaster.broadcast(
                room_id, round_start_event.model_dump(mode="json")
            )

        if fsm.state == GameState.FINISHED:
            finished_event = GameFinishedEvent(
                p1_score=fsm.p1_score, p2_score=fsm.p2_score, winner=winner
            )
            match_data = MatchCreate(
                p1_score=fsm.p1_score,
                p2_score=fsm.p2_score,
                winner_id=winner,
                player1_id=fsm.player1,
                player2_id=fsm.player2,
            )
            await self.match_service.create_match(match_data)
            await self.broadcaster.broadcast(
                room_id, finished_event.model_dump(mode="json")
            )
            await self.delete_room(room_id)
            return

        await self._save_fsm(room_id, fsm)

    async def handle_chat(self, room_id: UUID, message: str) -> None:
        await self.broadcaster.broadcast(
            room_id, ChatMessage(message=message).model_dump(mode="json")
        )

    def parse_message(self, event: dict) -> MoveEvent | DisconnectEvent | ChatEvent:
        return _adapter.validate_python(event)


def get_room_service(
    request: HTTPConnection,
    match_service: MatchService = Depends(get_match_service),
) -> RoomService:
    return RoomService(
        redis=request.app.state.redis,
        broadcaster=request.app.state.broadcaster,
        match_service=match_service,
    )


def get_broadcaster(request: HTTPConnection) -> RoomBroadcaster:
    return request.app.state.broadcaster
