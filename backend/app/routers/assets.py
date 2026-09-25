"""Asset dependency graph endpoint."""

from fastapi import APIRouter

from app.models.schemas import AssetGraphResponse
from app.services.risk_service import get_asset_graph

router = APIRouter(prefix="/api/assets", tags=["Assets"])


@router.get("/graph", response_model=AssetGraphResponse)
async def asset_graph() -> dict:
    return get_asset_graph()
