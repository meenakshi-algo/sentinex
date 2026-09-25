"""AI copilot — Groq LLM grounded in live platform data."""

from __future__ import annotations

import json

from groq import Groq

from app.config import get_settings
from app.services.risk_service import get_copilot_context

SYSTEM_PROMPT = """You are the CyberRisk Intelligence copilot for an enterprise GRC platform.
Answer ONLY using the JSON data provided below. If the question cannot be answered from
that data, say clearly: "That information is not available in the current dashboard data."

Rules:
- Quote specific numbers (ALE, VaR, risk score, driver percentages, framework coverage).
- Use USD formatting for financial figures (e.g. $4.2M).
- Be concise and actionable — this is for a CISO briefing.
- Never invent data not present in the context.
- The amber evidence feedback loop means control evidence flows back into the risk model.

Current platform data:
{context}
"""


def ask_copilot(question: str) -> dict:
    settings = get_settings()
    api_key = settings.get("groq_api_key", "")

    context = get_copilot_context()
    context_json = json.dumps(context, indent=2, default=str)

    if not api_key or api_key == "your_groq_api_key_here":
        return _fallback_answer(question, context)

    client = Groq(api_key=api_key)
    try:
        response = client.chat.completions.create(
            model=settings.get("groq_model", "llama-3.1-8b-instant"),
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT.format(context=context_json),
                },
                {"role": "user", "content": question},
            ],
            temperature=0.2,
            max_tokens=512,
        )
    except Exception:
        return _fallback_answer(question, context, provider_unavailable=True)

    answer = response.choices[0].message.content or ""
    return {"answer": answer.strip(), "grounded": True}


def _fallback_answer(question: str, context: dict, provider_unavailable: bool = False) -> dict:
    """Deterministic grounded response when Groq API key is not configured."""
    summary = context["risk_summary"]
    drivers = context["risk_drivers"]["drivers"][:3]
    top_driver = drivers[0]["label"] if drivers else "unknown"

    provider_note = (
        "Groq is currently unavailable or the configured model is not accessible - "
        "showing the grounded dashboard summary instead."
        if provider_unavailable
        else "Groq API key not configured — set GROQ_API_KEY for full LLM responses."
    )
    answer = (
        f"Based on current dashboard data: Enterprise risk score is {summary['enterprise_risk_score']}/100, "
        f"ALE is ${summary['ale']:,.0f}, VaR95 is ${summary['var_95']:,.0f}, "
        f"with {summary['critical_vuln_count']} critical/high findings. "
        f"Top risk driver: {top_driver} ({drivers[0]['percentage']}% of ALE). "
        f"({provider_note})"
    )
    return {"answer": answer, "grounded": True}
