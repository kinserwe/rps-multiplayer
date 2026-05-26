from fastapi import APIRouter, Depends

from src.matches.services import MatchService, get_match_service
from src.players.schemas import PlayerResponse

router = APIRouter(prefix="/matches", tags=["matches"])


@router.get("/leaderboard", response_model=list[PlayerResponse])
async def get_leaderboard(service: MatchService = Depends(get_match_service)):
    return await service.get_leaderboard()
