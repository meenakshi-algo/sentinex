"""Extended health and warm-up endpoints for deployment."""

from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health/warmup")
async def warmup() -> dict:
    """
    Warm up cold-start dependencies before a demo:
    - PostgreSQL connection
    - Risk engine (Monte Carlo + Bayesian network cache)
    """
    status: dict = {"status": "ok", "checks": {}}

    try:
        from app.db import get_connection

        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM assets")
                (asset_count,) = cur.fetchone()
        status["checks"]["database"] = {"ok": True, "assets": asset_count}
    except Exception as exc:
        status["status"] = "degraded"
        status["checks"]["database"] = {"ok": False, "error": str(exc)}

    try:
        from risk_engine.bayesian_network import recalculate_ale

        ale = recalculate_ale({"MFA": "High"})
        status["checks"]["risk_engine"] = {"ok": True, "sample_ale": ale}
    except Exception as exc:
        status["status"] = "degraded"
        status["checks"]["risk_engine"] = {"ok": False, "error": str(exc)}

    return status
