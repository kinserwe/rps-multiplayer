import jwt

from src.auth.schemas import PlayerRegister, TokenResponse, LoginRequest
from src.auth.utils import get_password_hash, verify_password
from src.core.config import settings
from src.core.security import create_access_token, create_refresh_token
from src.players.models import Player
from src.players.schemas import PlayerCreate
from src.players.services import PlayerService, get_player_service
from fastapi import HTTPException, status, Depends


class AuthService:
    def __init__(self, player_service: PlayerService):
        self.player_service = player_service

    async def register(self, data: PlayerRegister) -> Player:
        existing = await self.player_service.get_by_username(data.username)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already exists",
            )

        # Хэшируем пароль здесь, а не в PlayerService — сервис игроков не должен знать о паролях.
        # В БД хранится только хэш (bcrypt), сам пароль никуда не сохраняется.
        hashed = get_password_hash(data.password)
        return await self.player_service.create_player(
            PlayerCreate(username=data.username, password_hash=hashed)
        )

    async def login(self, data: LoginRequest) -> TokenResponse:
        player = await self.player_service.get_by_username(data.username)
        # Одинаковая ошибка при неверном логине и неверном пароле — не раскрываем, что именно неверно.
        if not player or not verify_password(data.password, str(player.password_hash)):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials"
            )

        # "sub" — стандартный JWT claim для идентификатора субъекта (пользователя).
        access_token = create_access_token({"sub": str(player.id)})
        refresh_token = create_refresh_token({"sub": str(player.id)})
        return TokenResponse(access_token=access_token, refresh_token=refresh_token)

    async def refresh(self, refresh_token: str) -> TokenResponse:
        """Обменивает refresh token на новую пару токенов (rotation)."""
        try:
            payload = jwt.decode(
                refresh_token,
                settings.jwt_secret_key,
                algorithms=[settings.jwt_algorithm],
            )
            player_id = payload.get("sub")
            if player_id is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
                )
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token expired"
            )
        except jwt.InvalidTokenError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
            )
        return TokenResponse(
            access_token=create_access_token({"sub": player_id}),
            refresh_token=create_refresh_token({"sub": player_id}),
        )


# get_auth_service — фабрика зависимостей FastAPI.
# FastAPI вызывает эту функцию при каждом запросе, подставляя PlayerService через Depends.
def get_auth_service(
    player_service: PlayerService = Depends(get_player_service),
) -> AuthService:
    return AuthService(player_service)
