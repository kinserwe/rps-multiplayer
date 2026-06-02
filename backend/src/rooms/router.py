from uuid import UUID

from fastapi import APIRouter, Depends
from starlette.websockets import WebSocket, WebSocketDisconnect

from src.rooms.broadcaster import RoomBroadcaster
from src.rooms.schemas import Room, MoveEvent, ChatEvent, DisconnectEvent, MoveAckEvent
from src.rooms.services import RoomService, get_room_service, get_broadcaster

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.post("")
async def create_room(room_service: RoomService = Depends(get_room_service)) -> Room:
    room = await room_service.create_room()
    return room


@router.get("")
async def list_rooms(
    room_service: RoomService = Depends(get_room_service),
) -> list[Room]:
    rooms = await room_service.list_rooms()
    return rooms


@router.delete("/{room_id}")
async def delete_room(
    room_id: UUID, room_service: RoomService = Depends(get_room_service)
) -> None:
    await room_service.delete_room(room_id)


# WebSocket-эндпоинт — держит соединение открытым на всё время игры.
# В отличие от HTTP, здесь нет запрос/ответ цикла — это постоянный канал.
@router.websocket("/ws/{room_id}")
async def websocket_room(
    websocket: WebSocket,
    room_id: UUID,
    room_service: RoomService = Depends(get_room_service),
    broadcaster: RoomBroadcaster = Depends(get_broadcaster),
):
    await websocket.accept()

    # player_id передаётся как query-параметр (?player_id=...) потому что
    # браузерный WebSocket API не поддерживает кастомные заголовки при подключении.
    player_id_str = websocket.query_params.get("player_id")
    if not player_id_str:
        await websocket.close(code=1008)  # 1008 — Policy Violation
        return

    player_id = UUID(player_id_str)

    # Регистрируем соединение в broadcaster (in-memory) и обновляем FSM в Redis.
    broadcaster.connect(room_id, websocket)
    await room_service.join_room(room_id, player_id)

    try:
        # Бесконечный цикл приёма сообщений — выходим по DisconnectEvent или исключению.
        while True:
            data = await websocket.receive_json()
            event = room_service.parse_message(data)
            if isinstance(event, MoveEvent):
                await room_service.handle_move(room_id, player_id, event)
                # MoveAck отправляем только отправителю, не через broadcast.
                await websocket.send_json(MoveAckEvent().model_dump(mode="json"))
            elif isinstance(event, ChatEvent):
                await room_service.handle_chat(room_id, event.message)
            elif isinstance(event, DisconnectEvent):
                break

    except WebSocketDisconnect:
        # Клиент закрыл вкладку или потерял соединение — нормальная ситуация.
        pass
    finally:
        # finally выполняется всегда — и при явном DisconnectEvent, и при обрыве связи.
        broadcaster.disconnect(room_id, websocket)
        await room_service.leave_room(room_id, player_id)
