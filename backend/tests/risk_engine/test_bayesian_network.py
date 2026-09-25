"""Unit tests for Bayesian network ALE recalculation."""

import pytest

from risk_engine.bayesian_network import baseline_ale, recalculate_ale


def test_recalculate_ale_is_positive():
    ale = recalculate_ale({"MFA": "High", "PAM": "Medium"})
    assert ale > 0


def test_recalculate_ale_changes_with_evidence():
    strong_controls = recalculate_ale(
        {"MFA": "High", "PAM": "High", "EDR": "High", "Patch Management": "High"}
    )
    weak_controls = recalculate_ale(
        {"MFA": "Low", "PAM": "Low", "EDR": "Low", "Patch Management": "Low"}
    )
    assert weak_controls > strong_controls
    assert abs(weak_controls - strong_controls) > 100_000


def test_pam_low_increases_ale_vs_high():
    pam_high = recalculate_ale({"PAM": "High"})
    pam_low = recalculate_ale({"PAM": "Low"})
    assert pam_low > pam_high


def test_baseline_ale_is_positive():
    assert baseline_ale() > 0
