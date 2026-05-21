from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from src.core.redis_client import redis_client
from src.rooms.broadcaster import RoomBroadcaster
from src.rooms.router import router as room_router
from src.rooms.services import RoomService


@asynccontextmanager
async def lifespan(app: FastAPI):
    redis = redis_client
    broadcaster = RoomBroadcaster()
    room_service = RoomService(redis, broadcaster)

    app.state.redis = redis
    app.state.broadcaster = broadcaster
    app.state.room_service = room_service

    yield
    await redis.close()


app = FastAPI(lifespan=lifespan)

app.include_router(room_router, prefix="/api")


origins = [
    "http://localhost:3000",
    "http://localhost:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
