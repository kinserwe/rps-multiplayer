from typing import Annotated

from fastapi import APIRouter, Depends, status

from src.auth.schemas import PlayerRegister, LoginRequest, TokenResponse, RefreshRequest
from src.auth.services import AuthService, get_auth_service
from src.core.dependencies import get_current_player
from src.players.models import Player
from src.players.schemas import PlayerResponse

router = APIRouter(prefix="/auth", tags=["auth"])

AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]
CurrentPlayerDep = Annotated[Player, Depends(get_current_player)]


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, service: AuthServiceDep):
    return await service.login(data)


@router.post(
    "/register", status_code=status.HTTP_201_CREATED, response_model=PlayerResponse
)
async def register(data: PlayerRegister, service: AuthServiceDep):
    return await service.register(data)


@router.get("/me", response_model=PlayerResponse)
async def me(player: CurrentPlayerDep):
    return player


@router.post("/refresh", response_model=TokenResponse)
async def refresh(data: RefreshRequest, service: AuthServiceDep):
    return await service.refresh(data.refresh_token)
