from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from src.core.config import settings

# Один движок на весь процесс — управляет пулом соединений к PostgreSQL.
# Пул соединений = несколько открытых соединений к БД, переиспользуемых между запросами,
# вместо открытия нового соединения на каждый HTTP-запрос.
engine = create_async_engine(settings.database_url)

# expire_on_commit=False — после сохранения в БД объекты Player/Match остаются доступными.
# По умолчанию SQLAlchemy "просрочивает" их и при следующем обращении делает лишний SELECT.
AsyncSessionLocal = async_sessionmaker(
    bind=engine, class_=AsyncSession, expire_on_commit=False
)


# Родительский класс для всех ORM-моделей (Player, Match).
# SQLAlchemy смотрит на его наследников чтобы знать какие таблицы создавать/использовать.
class Base(DeclarativeBase):
    pass


# FastAPI вызывает get_db для каждого запроса, передаёт сессию в обработчик через Depends.
# yield — отдаём сессию обработчику, ждём завершения запроса, потом закрываем сессию.
# Сессия закроется даже если в обработчике произошла ошибка — гарантируется конструкцией async with.
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
