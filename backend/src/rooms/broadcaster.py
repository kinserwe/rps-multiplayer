from collections import defaultdict
from uuid import UUID

from starlette.websockets import WebSocket


class RoomBroadcaster:
    def __init__(self):
        self.rooms: dict[UUID, set[WebSocket]] = defaultdict(set)

    def connect(self, room_id: UUID, websocket: WebSocket) -> None:
        self.rooms[room_id].add(websocket)

    def disconnect(self, room_id: UUID, websocket: WebSocket) -> None:
        if room_id in self.rooms:
            self.rooms[room_id].discard(websocket)

            if not self.rooms[room_id]:
                del self.rooms[room_id]

    async def broadcast(self, room_id: UUID, message: dict) -> None:
        if room_id not in self.rooms:
            return

        dead = []

        for ws in self.rooms[room_id]:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)

        for ws in dead:
            self.disconnect(room_id, ws)
