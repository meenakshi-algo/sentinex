"""Unit tests for Monte Carlo simulation."""

import pytest

from risk_engine.fair import AssetInput, FindingInput
from risk_engine.monte_carlo import run_monte_carlo


def _sample_assets() -> list[AssetInput]:
    return [
        AssetInput(
            asset_id="a1",
            name="Core Banking Switch",
            criticality_score=98.0,
            business_unit="Retail Banking",
            control_effectiveness=72.0,
            findings=[
                FindingInput(cvss_score=9.0, exploit_status="Active Exploit", severity="critical"),
            ],
        ),
        AssetInput(
            asset_id="a2",
            name="Payment Gateway API",
            criticality_score=95.0,
            business_unit="Payments",
            control_effectiveness=68.0,
            findings=[
                FindingInput(cvss_score=7.5, exploit_status="PoC Available", severity="high"),
            ],
        ),
    ]


def test_monte_carlo_var_exceeds_mean():
    result = run_monte_carlo(_sample_assets(), trials=5000, seed=42)
    assert result.mean_loss > 0
    assert result.var_95 > result.mean_loss


def test_monte_carlo_all_losses_non_negative():
    result = run_monte_carlo(_sample_assets(), trials=1000, seed=7)
    assert (result.loss_samples >= 0).all()


def test_loss_exceedance_curve_shape():
    result = run_monte_carlo(_sample_assets(), trials=2000, seed=99)
    curve = result.loss_exceedance_curve
    assert len(curve) > 0
    assert curve[0]["probability_of_exceeding"] >= curve[-1]["probability_of_exceeding"]
    for point in curve:
        assert "loss_threshold" in point
        assert "probability_of_exceeding" in point
