"""FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import assets, compliance, copilot, decision_support, grc, health, risk, risk_acceptances

settings = get_settings()

app = FastAPI(
    title="CyberRisk Intelligence API",
    description=(
        "AI-powered continuous cyber risk quantification platform — "
        "converts security telemetry into financial risk numbers (ALE, VaR)."
    ),
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings["cors_origins"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(risk.router)
app.include_router(decision_support.router)
app.include_router(health.router)
app.include_router(assets.router)
app.include_router(grc.router)
app.include_router(compliance.router)
app.include_router(risk_acceptances.router)
app.include_router(copilot.router)


@app.get("/health")
async def health_check() -> dict:
    """Health-check endpoint for deployment warm-up and monitoring."""
    return {"status": "ok", "service": "cyberrisk-intelligence-api"}


@app.get("/api/health")
async def api_health_check() -> dict:
    """Namespaced health check under /api for frontend proxy consistency."""
    return {"status": "ok", "service": "cyberrisk-intelligence-api"}
