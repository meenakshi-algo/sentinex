"""AI copilot endpoint."""

from fastapi import APIRouter

from app.models.schemas import CopilotRequest, CopilotResponse
from app.services.copilot_service import ask_copilot

router = APIRouter(prefix="/api/copilot", tags=["Copilot"])


@router.post("/ask", response_model=CopilotResponse)
async def copilot_ask(body: CopilotRequest) -> dict:
    return ask_copilot(body.question)
