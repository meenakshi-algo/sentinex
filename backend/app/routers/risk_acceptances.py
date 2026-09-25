"""Risk acceptance / exception workflow."""

from fastapi import APIRouter

from app.db import get_connection
from app.models.schemas import RiskAcceptanceCreate, RiskAcceptanceItem
from app.services.data_loader import insert_risk_acceptance, load_risk_acceptances

router = APIRouter(prefix="/api/risk-acceptances", tags=["Risk Acceptances"])


@router.get("", response_model=list[RiskAcceptanceItem])
async def list_risk_acceptances() -> list[dict]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            return load_risk_acceptances(cur)


@router.post("", response_model=RiskAcceptanceItem, status_code=201)
async def create_risk_acceptance(body: RiskAcceptanceCreate) -> dict:
    with get_connection() as conn:
        with conn.cursor() as cur:
            return insert_risk_acceptance(cur, body.model_dump())
