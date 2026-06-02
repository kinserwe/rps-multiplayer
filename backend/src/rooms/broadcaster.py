from collections import defaultdict
from uuid import UUID

from starlette.websockets import WebSocket


# Хранит активные WebSocket-соединения в памяти процесса.
# Каждая комната — множество соединений: один игрок = одно соединение.
# Broadcast = отправить одно сообщение всем игрокам в комнате одновременно.
#
# Важно: данные в памяти процесса. При горизонтальном масштабировании (несколько серверов)
# игроки с разных серверов не получат события друг от друга — нужен Redis Pub/Sub.
class RoomBroadcaster:
    def __init__(self):
        self.rooms: dict[UUID, set[WebSocket]] = defaultdict(set)

    def connect(self, room_id: UUID, websocket: WebSocket) -> None:
        self.rooms[room_id].add(websocket)

    def disconnect(self, room_id: UUID, websocket: WebSocket) -> None:
        if room_id in self.rooms:
            self.rooms[room_id].discard(websocket)

            # Если комната опустела — убираем её из словаря чтобы не копить мусор
            if not self.rooms[room_id]:
                del self.rooms[room_id]

    async def broadcast(self, room_id: UUID, message: dict) -> None:
        if room_id not in self.rooms:
            return

        # Нельзя удалять из множества во время итерации по нему —
        # собираем упавшие соединения отдельно, удаляем после
        dead = []

        for ws in self.rooms[room_id]:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)

        for ws in dead:
            self.disconnect(room_id, ws)
