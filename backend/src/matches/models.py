from datetime import datetime
from uuid import UUID, uuid4

from src.core.database import Base
from sqlalchemy import DateTime, func, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column


class Match(Base):
    __tablename__ = "matches"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    player1_id: Mapped[UUID] = mapped_column(ForeignKey("players.id"))
    player2_id: Mapped[UUID] = mapped_column(ForeignKey("players.id"))
    winner_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("players.id"), nullable=True
    )
    p1_score: Mapped[int]
    p2_score: Mapped[int]
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    finished_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
