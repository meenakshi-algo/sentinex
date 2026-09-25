"""Compliance framework coverage."""

from fastapi import APIRouter

from app.models.schemas import ComplianceResponse
from app.services.risk_service import get_compliance_frameworks

router = APIRouter(prefix="/api/compliance", tags=["Compliance"])


@router.get("/frameworks", response_model=ComplianceResponse)
async def framework_coverage() -> dict:
    return get_compliance_frameworks()
