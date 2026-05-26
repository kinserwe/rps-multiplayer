from uuid import UUID

from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.database import get_db
from src.players.models import Player
from src.players.schemas import PlayerCreate


class PlayerService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_player(self, data: PlayerCreate) -> Player:
        player = Player(username=data.username, password_hash=data.password_hash)
        self.db.add(player)
        await self.db.commit()
        await self.db.refresh(player)
        return player

    async def get_by_id(self, player_id: UUID) -> Player | None:
        return await self.db.get(Player, player_id)

    async def get_by_username(self, username: str) -> Player | None:
        result = await self.db.execute(
            select(Player).where(Player.username == username)
        )
        return result.scalar_one_or_none()


def get_player_service(db: AsyncSession = Depends(get_db)) -> PlayerService:
    return PlayerService(db)
