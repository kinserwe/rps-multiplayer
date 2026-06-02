import jwt

from datetime import timedelta, datetime, UTC

from src.core.config import settings

# Две разновидности токенов с разным сроком жизни:
# - Access token (минуты): прикладывается к каждому запросу. Короткий срок — если украли, быстро устареет.
# - Refresh token (дни): хранится у клиента, используется только для получения нового access token.
#
# Сервер не хранит токены — при каждом запросе проверяет подпись и срок действия.


def create_access_token(data: dict) -> str:
    expire = datetime.now(UTC) + timedelta(minutes=settings.access_token_expire_minutes)
    # Добавляем "exp" (expiration) в payload токена — jwt.decode автоматически проверит срок
    return jwt.encode(
        {**data, "exp": expire},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )


def create_refresh_token(data: dict) -> str:
    expire = datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days)
    return jwt.encode(
        {**data, "exp": expire},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
