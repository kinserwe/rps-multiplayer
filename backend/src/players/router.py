from uuid import UUID

from fastapi import APIRouter, Depends, status, HTTPException

from src.matches.schemas import MatchResponse
from src.matches.services import MatchService, get_match_service
from src.players.schemas import PlayerResponse
from src.players.services import PlayerService, get_player_service

router = APIRouter(prefix="/players", tags=["players"])


@router.get("/{player_id}", response_model=PlayerResponse)
async def get_player(
    player_id: UUID, service: PlayerService = Depends(get_player_service)
):
    player = await service.get_by_id(player_id)
    if player is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Player not found"
        )
    return player


@router.get("/{player_id}/matches", response_model=list[MatchResponse])
async def get_matches(
    player_id: UUID,
    match_service: MatchService = Depends(get_match_service),
    player_service: PlayerService = Depends(get_player_service),
):
    player = await player_service.get_by_id(player_id)
    if player is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Player not found"
        )

    return await match_service.get_player_matches(player)
