"""Unit tests for SHAP driver attribution."""

import pytest

from risk_engine.attribution import compute_driver_attribution


def test_shapley_values_sum_to_total_ale():
    result = compute_driver_attribution(seed=42)
    shap_sum = sum(d.shapley_value for d in result.drivers)
    assert result.total_ale > 0
    assert abs(shap_sum - result.total_ale) < result.total_ale * 0.05


def test_six_drivers_returned():
    result = compute_driver_attribution()
    assert len(result.drivers) == 6


def test_higher_exposure_increases_attribution():
    low = compute_driver_attribution(
        driver_scores={
            "unpatched_cves": 20.0,
            "third_party_access": 20.0,
            "iam_sprawl": 20.0,
            "legacy_interfaces": 20.0,
            "phishing_susceptible_endpoints": 20.0,
            "cloud_misconfiguration": 20.0,
        },
        seed=42,
    )
    high = compute_driver_attribution(
        driver_scores={
            "unpatched_cves": 90.0,
            "third_party_access": 90.0,
            "iam_sprawl": 90.0,
            "legacy_interfaces": 90.0,
            "phishing_susceptible_endpoints": 90.0,
            "cloud_misconfiguration": 90.0,
        },
        seed=42,
    )
    assert high.total_ale > low.total_ale
