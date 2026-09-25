"""Risk quantification endpoints."""

from fastapi import APIRouter

from app.models.schemas import DriversResponse, RiskSummaryResponse
from app.services.risk_service import get_risk_drivers, get_risk_summary

router = APIRouter(prefix="/api/risk", tags=["Risk"])


@router.get("/summary", response_model=RiskSummaryResponse)
async def risk_summary() -> dict:
    return get_risk_summary()


@router.get("/drivers", response_model=DriversResponse)
async def risk_drivers() -> dict:
    return get_risk_drivers()
