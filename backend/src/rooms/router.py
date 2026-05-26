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


@router.websocket("/ws/{room_id}")
async def websocket_room(
    websocket: WebSocket,
    room_id: UUID,
    room_service: RoomService = Depends(get_room_service),
    broadcaster: RoomBroadcaster = Depends(get_broadcaster),
):
    await websocket.accept()

    player_id_str = websocket.query_params.get("player_id")
    if not player_id_str:
        await websocket.close(code=1008)
        return

    player_id = UUID(player_id_str)

    broadcaster.connect(room_id, websocket)
    await room_service.join_room(room_id, player_id)

    try:
        while True:
            data = await websocket.receive_json()
            event = room_service.parse_message(data)
            if isinstance(event, MoveEvent):
                await room_service.handle_move(room_id, player_id, event)
                await websocket.send_json(MoveAckEvent().model_dump(mode="json"))
            elif isinstance(event, ChatEvent):
                await room_service.handle_chat(room_id, event.message)
            elif isinstance(event, DisconnectEvent):
                break

    except WebSocketDisconnect:
        pass
    finally:
        broadcaster.disconnect(room_id, websocket)
        await room_service.leave_room(room_id)
