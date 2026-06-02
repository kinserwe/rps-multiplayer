from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from src.core.redis_client import redis_client
from src.rooms.broadcaster import RoomBroadcaster
from src.rooms.router import router as room_router
from src.players.router import router as player_router
from src.auth.router import router as auth_router
from src.matches.router import router as match_router


# lifespan — аналог Django's AppConfig.ready(), но асинхронный.
# Код до yield выполняется при старте сервера, после yield — при остановке.
# Здесь создаём синглтоны, которые должны жить весь цикл приложения:
# Redis-соединение и RoomBroadcaster (хранит активные WebSocket-соединения в памяти).
# Они кладутся в app.state и достаются через request.app.state в зависимостях.
@asynccontextmanager
async def lifespan(app: FastAPI):
    redis = redis_client
    broadcaster = RoomBroadcaster()

    app.state.redis = redis
    app.state.broadcaster = broadcaster

    yield
    await redis.close()


app = FastAPI(lifespan=lifespan)

# Каждый роутер — отдельный модуль (rooms, players, auth, matches).
# prefix="/api" добавляется здесь один раз, а не в каждом роутере.
app.include_router(room_router, prefix="/api")
app.include_router(player_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(match_router, prefix="/api")


# CORS — браузер блокирует запросы с одного домена/порта к другому.
# allow_origins — список разрешённых источников (фронтенд).
# allow_credentials=True нужно для передачи cookies/заголовков авторизации.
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
