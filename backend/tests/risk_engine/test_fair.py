"""Unit tests for FAIR calculations."""

import pytest

from risk_engine.fair import (
    AssetInput,
    FindingInput,
    aggregate_enterprise_risk,
    calculate_asset_risk,
    calculate_enterprise_ale,
)


def _sample_asset(
    criticality: float = 85.0,
    control: float = 70.0,
    findings: list[FindingInput] | None = None,
) -> AssetInput:
    return AssetInput(
        asset_id="asset-1",
        name="Payment Gateway API",
        criticality_score=criticality,
        business_unit="Payments",
        control_effectiveness=control,
        findings=findings
        or [
            FindingInput(cvss_score=8.5, exploit_status="Active Exploit", severity="high"),
            FindingInput(cvss_score=5.2, exploit_status="PoC Available", severity="medium"),
        ],
    )


def test_asset_ale_is_positive():
    result = calculate_asset_risk(_sample_asset())
    assert result.expected_annual_loss > 0
    assert result.loss_event_frequency > 0
    assert result.loss_magnitude > 0


def test_enterprise_ale_is_positive():
    assets = [
        _sample_asset(),
        AssetInput(
            asset_id="asset-2",
            name="IAM Directory",
            criticality_score=92.0,
            business_unit="Identity & Access",
            control_effectiveness=68.0,
            findings=[
                FindingInput(cvss_score=7.1, exploit_status="PoC Available", severity="high"),
            ],
        ),
    ]
    ale = calculate_enterprise_ale(assets)
    assert ale > 0


def test_control_effectiveness_reduces_ale():
    weak = calculate_asset_risk(_sample_asset(control=30.0))
    strong = calculate_asset_risk(_sample_asset(control=90.0))
    assert weak.expected_annual_loss > strong.expected_annual_loss


def test_aggregate_by_business_unit():
    assets = [
        _sample_asset(),
        AssetInput(
            asset_id="asset-2",
            name="Core Banking Switch",
            criticality_score=98.0,
            business_unit="Retail Banking",
            findings=[
                FindingInput(cvss_score=9.1, exploit_status="Active Exploit", severity="critical"),
            ],
        ),
    ]
    result = aggregate_enterprise_risk(assets)
    assert "Payments" in result.by_business_unit
    assert "Retail Banking" in result.by_business_unit
    assert result.enterprise_ale > 0
