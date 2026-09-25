"""GRC and compliance endpoints."""

from fastapi import APIRouter

from app.db import get_connection
from app.models.schemas import ComplianceResponse, ControlItem, EvidenceItem
from app.services.data_loader import load_controls, load_evidence_feed
from app.services.risk_service import get_compliance_frameworks

router = APIRouter(prefix="/api/grc", tags=["GRC"])


@router.get("/controls", response_model=list[ControlItem])
async def list_controls() -> list[dict]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            controls = load_controls(cur)
    return [
        {
            "id": c.id,
            "name": c.name,
            "effectiveness_score": c.effectiveness_score,
            "framework_mapping": c.framework_mapping,
            "ccm_status": c.ccm_status,
        }
        for c in controls
    ]


@router.get("/evidence-feed", response_model=list[EvidenceItem])
async def evidence_feed() -> list[dict]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            return load_evidence_feed(cur)
