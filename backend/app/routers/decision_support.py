"""What-if simulation and investment optimization."""

from fastapi import APIRouter

from app.models.schemas import OptimizeRequest, OptimizeResponse, SimulateRequest, SimulateResponse
from app.services.risk_service import optimize_portfolio, simulate_risk

router = APIRouter(prefix="/api", tags=["Decision Support"])


@router.post("/simulate", response_model=SimulateResponse)
async def simulate(body: SimulateRequest) -> dict:
    return simulate_risk(
        mfa_coverage=body.mfa_coverage,
        patch_sla_days=body.patch_sla_days,
        edr_coverage=body.edr_coverage,
        budget=body.budget,
    )


@router.post("/optimize", response_model=OptimizeResponse)
async def optimize(body: OptimizeRequest) -> dict:
    return optimize_portfolio(body.budget)
