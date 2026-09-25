"""Unit tests for investment knapsack optimizer."""

import pytest

from risk_engine.optimizer import InvestmentOption, optimize_investments


def _sample_investments() -> list[InvestmentOption]:
    return [
        InvestmentOption("1", "Enterprise MFA Rollout", 450_000, 1_200_000),
        InvestmentOption("2", "EDR Deployment", 320_000, 890_000),
        InvestmentOption("3", "PAM Vault Upgrade", 280_000, 750_000),
        InvestmentOption("4", "Patch SLA Program", 180_000, 620_000),
        InvestmentOption("5", "Third-Party Risk Platform", 150_000, 410_000),
        InvestmentOption("6", "Cloud DLP Expansion", 220_000, 530_000),
    ]


def test_knapsack_respects_budget():
    budget = 500_000
    result = optimize_investments(_sample_investments(), budget)
    assert result.total_cost <= budget + 1  # integer rounding tolerance


def test_knapsack_selects_positive_reduction():
    result = optimize_investments(_sample_investments(), 400_000)
    assert result.total_ale_reduction > 0
    assert len(result.selected) >= 1


def test_knapsack_zero_budget_selects_nothing():
    result = optimize_investments(_sample_investments(), 0)
    assert result.selected == []
    assert result.total_cost == 0


def test_efficient_frontier_is_monotonic():
    result = optimize_investments(_sample_investments(), 1_000_000)
    frontier = result.efficient_frontier
    assert len(frontier) == len(_sample_investments()) + 1
    for i in range(1, len(frontier)):
        assert frontier[i]["cumulative_cost"] >= frontier[i - 1]["cumulative_cost"]
        assert frontier[i]["cumulative_reduction"] >= frontier[i - 1]["cumulative_reduction"]
