from datetime import datetime, UTC

from fastapi import Depends
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.database import get_db
from src.matches.models import Match
from src.matches.schemas import MatchCreate
from src.matches.utils import calculate_elo
from src.players.models import Player


class MatchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_match(self, data: MatchCreate) -> Match:
        p1 = await self.db.get(Player, data.player1_id)
        p2 = await self.db.get(Player, data.player2_id)

        assert p1 is not None and p2 is not None

        p1_new_elo, p2_new_elo = calculate_elo(
            p1.elo, p2.elo, data.winner_id, data.player1_id
        )

        p1.peak_elo = max(p1.peak_elo, p1_new_elo)
        p2.peak_elo = max(p2.peak_elo, p2_new_elo)
        p1.elo = p1_new_elo
        p2.elo = p2_new_elo

        match = Match(
            player1_id=data.player1_id,
            player2_id=data.player2_id,
            winner_id=data.winner_id,
            finished_at=datetime.now(UTC),
            p1_score=data.p1_score,
            p2_score=data.p2_score,
        )

        self.db.add(match)
        await self.db.commit()
        await self.db.refresh(match)
        return match

    async def get_player_matches(self, player: Player) -> list[Match]:
        result = await self.db.execute(
            select(Match)
            .where(or_(Match.player1_id == player.id, Match.player2_id == player.id))
            .order_by(Match.finished_at.asc())
        )
        return list(result.scalars().all())

    async def get_leaderboard(self) -> list[Player]:
        result = await self.db.execute(
            select(Player).order_by(Player.elo.desc()).limit(10)
        )
        return list(result.scalars().all())


def get_match_service(db: AsyncSession = Depends(get_db)) -> MatchService:
    return MatchService(db)
