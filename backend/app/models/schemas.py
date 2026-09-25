"""Pydantic request/response schemas for the API."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, Field


class RiskSummaryResponse(BaseModel):
    enterprise_risk_score: float
    ale: float
    var_95: float
    critical_vuln_count: int
    trend_12m: list[dict[str, float | str]]
    loss_exceedance_curve: list[dict[str, float]] = []


class DriverItem(BaseModel):
    driver: str
    shapley_value: float
    percentage: float
    label: str


class DriversResponse(BaseModel):
    total_ale: float
    drivers: list[DriverItem]


class GraphNode(BaseModel):
    id: str
    name: str
    criticality_score: float
    business_unit: str
    chokepoint: bool


class GraphEdge(BaseModel):
    source: str
    target: str


class AssetGraphResponse(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]


class SimulateRequest(BaseModel):
    mfa_coverage: float = Field(ge=0, le=100, default=70)
    patch_sla_days: float = Field(ge=1, le=365, default=30)
    edr_coverage: float = Field(ge=0, le=100, default=75)
    budget: float = Field(ge=0, default=500_000)


class SimulateResponse(BaseModel):
    projected_ale: float
    risk_score: float
    baseline_ale: float
    ale_reduction: float
    control_evidence: dict[str, str]


class OptimizeRequest(BaseModel):
    budget: float = Field(ge=0)


class InvestmentItem(BaseModel):
    id: str
    name: str
    cost: float
    ale_reduction: float
    rosi: float


class InvestmentWithSelection(InvestmentItem):
    selected: bool = False


class OptimizeResponse(BaseModel):
    budget: float
    total_cost: float
    total_ale_reduction: float
    selected: list[InvestmentItem]
    all_investments: list[InvestmentWithSelection] = []
    efficient_frontier: list[dict[str, float]]


class ControlItem(BaseModel):
    id: str
    name: str
    effectiveness_score: float
    framework_mapping: dict[str, list[str]]
    ccm_status: str


class EvidenceItem(BaseModel):
    id: str
    control_id: str
    control_name: str
    timestamp: datetime
    effectiveness_score: float
    source: str


class RiskAcceptanceCreate(BaseModel):
    description: str
    owner: str
    approval_chain: list[str]
    expiry_date: date
    status: str = "pending"


class RiskAcceptanceItem(RiskAcceptanceCreate):
    id: str
    created_at: datetime


class FrameworkCoverage(BaseModel):
    framework: str
    coverage_pct: float
    mapped_controls: int
    total_controls: int


class ComplianceResponse(BaseModel):
    frameworks: list[FrameworkCoverage]


class CopilotRequest(BaseModel):
    question: str


class CopilotResponse(BaseModel):
    answer: str
    grounded: bool
