from uuid import UUID

import jwt

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from src.core.config import settings
from src.players.models import Player
from src.players.services import PlayerService, get_player_service

# OAuth2PasswordBearer — извлекает токен из заголовка Authorization: Bearer <token>.
# tokenUrl — только для OpenAPI-документации (Swagger UI), не влияет на логику.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


# get_current_player — зависимость для защищённых эндпоинтов.
# Добавь Depends(get_current_player) к любому роуту — он автоматически проверит токен.
# Пример использования: player: Player = Depends(get_current_player)
async def get_current_player(
    token: str = Depends(oauth2_scheme),
    player_service: PlayerService = Depends(get_player_service),
) -> Player:
    try:
        # jwt.decode проверяет подпись и срок действия токена.
        # "sub" (subject) — стандартное JWT-поле для идентификатора пользователя.
        payload = jwt.decode(
            token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
        )
        player_id: str = payload.get("sub")
        if not player_id:
            raise ValueError
    except (jwt.InvalidTokenError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
        )

    player = await player_service.get_by_id(UUID(player_id))
    if not player:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Player not found"
        )

    return player
