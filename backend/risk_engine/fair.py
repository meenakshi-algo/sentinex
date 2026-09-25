"""FAIR-based Expected Annual Loss calculations."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Iterable

EXPLOIT_MULTIPLIERS: dict[str, float] = {
    "Active Exploit": 1.0,
    "PoC Available": 0.72,
    "No Known Exploit": 0.35,
    "Unknown": 0.5,
}

SEVERITY_LOSS_MULTIPLIERS: dict[str, float] = {
    "critical": 2.5,
    "high": 1.8,
    "medium": 1.0,
    "low": 0.5,
}


@dataclass
class FindingInput:
    cvss_score: float
    exploit_status: str
    severity: str = "medium"


@dataclass
class AssetInput:
    asset_id: str
    name: str
    criticality_score: float
    business_unit: str
    findings: list[FindingInput] = field(default_factory=list)
    control_effectiveness: float = 70.0


@dataclass
class AssetRiskResult:
    asset_id: str
    name: str
    business_unit: str
    criticality_score: float
    loss_event_frequency: float
    loss_magnitude: float
    expected_annual_loss: float


@dataclass
class EnterpriseRiskResult:
    enterprise_ale: float
    by_business_unit: dict[str, float]
    by_asset: list[AssetRiskResult]


def exploit_multiplier(exploit_status: str) -> float:
    return EXPLOIT_MULTIPLIERS.get(exploit_status, 0.5)


def vulnerability_score(
    cvss_score: float,
    exploit_status: str,
    control_effectiveness: float,
) -> float:
    """Vulnerability as a function of CVSS, exploit availability, and controls."""
    base = (cvss_score / 10.0) * exploit_multiplier(exploit_status)
    control_factor = max(0.0, min(1.0, control_effectiveness / 100.0))
    adjusted = base * (1.0 - 0.75 * control_factor)
    return max(0.01, min(0.99, adjusted))


def threat_event_frequency(criticality_score: float) -> float:
    """Annual threat event frequency scaled by asset criticality."""
    normalized = max(0.0, min(100.0, criticality_score)) / 100.0
    return 0.4 + normalized * 4.6


def loss_magnitude(
    criticality_score: float,
    findings: Iterable[FindingInput],
) -> tuple[float, float]:
    """Primary + secondary loss magnitude in currency units."""
    findings_list = list(findings)
    if findings_list:
        severity_factor = sum(
            SEVERITY_LOSS_MULTIPLIERS.get(f.severity.lower(), 1.0) for f in findings_list
        ) / len(findings_list)
        cvss_factor = sum(f.cvss_score for f in findings_list) / len(findings_list) / 10.0
    else:
        severity_factor = 0.6
        cvss_factor = 0.3

    base = (criticality_score / 100.0) * 1_500_000.0
    primary = base * (0.6 + 0.4 * cvss_factor) * severity_factor
    secondary = primary * 0.35
    return primary, secondary


def calculate_asset_risk(asset: AssetInput) -> AssetRiskResult:
    """Compute LEF, loss magnitude, and ALE for a single asset."""
    tev = threat_event_frequency(asset.criticality_score)

    if asset.findings:
        vuln = sum(
            vulnerability_score(
                f.cvss_score,
                f.exploit_status,
                asset.control_effectiveness,
            )
            for f in asset.findings
        ) / len(asset.findings)
    else:
        vuln = vulnerability_score(3.0, "Unknown", asset.control_effectiveness)

    lef = tev * vuln
    primary, secondary = loss_magnitude(asset.criticality_score, asset.findings)
    magnitude = primary + secondary
    ale = lef * magnitude

    return AssetRiskResult(
        asset_id=asset.asset_id,
        name=asset.name,
        business_unit=asset.business_unit,
        criticality_score=asset.criticality_score,
        loss_event_frequency=lef,
        loss_magnitude=magnitude,
        expected_annual_loss=ale,
    )


def aggregate_enterprise_risk(assets: list[AssetInput]) -> EnterpriseRiskResult:
    """
    Aggregate asset ALE bottom-up to business units and enterprise total.
    Uses criticality-weighted averaging within each business unit.
    """
    asset_results = [calculate_asset_risk(asset) for asset in assets]

    by_business_unit: dict[str, float] = {}
    bu_weights: dict[str, float] = {}

    for result in asset_results:
        weight = max(result.criticality_score, 1.0)
        by_business_unit[result.business_unit] = (
            by_business_unit.get(result.business_unit, 0.0)
            + result.expected_annual_loss * weight
        )
        bu_weights[result.business_unit] = (
            bu_weights.get(result.business_unit, 0.0) + weight
        )

    normalized_bu = {
        bu: total / bu_weights[bu] for bu, total in by_business_unit.items()
    }

    if asset_results:
        total_weight = sum(max(r.criticality_score, 1.0) for r in asset_results)
        enterprise_ale = sum(
            r.expected_annual_loss * max(r.criticality_score, 1.0)
            for r in asset_results
        ) / total_weight
    else:
        enterprise_ale = 0.0

    return EnterpriseRiskResult(
        enterprise_ale=enterprise_ale,
        by_business_unit=normalized_bu,
        by_asset=asset_results,
    )


def calculate_enterprise_ale(assets: list[AssetInput]) -> float:
    """Convenience wrapper returning enterprise-level ALE."""
    return aggregate_enterprise_risk(assets).enterprise_ale
