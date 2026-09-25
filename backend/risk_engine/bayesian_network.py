"""Bayesian network for control-evidence-driven ALE recalculation."""

from __future__ import annotations

from functools import lru_cache

from pgmpy.factors.discrete import TabularCPD
from pgmpy.inference import VariableElimination
from pgmpy.models import DiscreteBayesianNetwork

# Discrete node states
CONTROL_STATES = ["High", "Medium", "Low"]
VULN_STATES = ["Low", "Medium", "High"]
LEF_STATES = ["Low", "Medium", "High"]
LOSS_STATES = ["Low", "Medium", "High", "Critical"]

# Map inferred loss state to annual loss (USD)
LOSS_STATE_VALUES: dict[str, float] = {
    "Low": 750_000.0,
    "Medium": 2_400_000.0,
    "High": 5_800_000.0,
    "Critical": 12_500_000.0,
}

STATE_NAMES: dict[str, list[str]] = {
    "ControlEffectiveness": ["Low", "Medium", "High"],
    "Vulnerability": ["Low", "Medium", "High"],
    "LossEventFrequency": ["Low", "Medium", "High"],
    "FinancialLoss": ["Low", "Medium", "High", "Critical"],
}

CONTROL_EVIDENCE_SCORES: dict[str, float] = {
    "High": 1.0,
    "Medium": 0.58,
    "Low": 0.22,
}


def _build_model() -> DiscreteBayesianNetwork:
    """
    ControlEffectiveness → Vulnerability → LossEventFrequency → FinancialLoss
    Degraded control effectiveness increases downstream risk nodes.
    """
    model = DiscreteBayesianNetwork(
        [
            ("ControlEffectiveness", "Vulnerability"),
            ("Vulnerability", "LossEventFrequency"),
            ("LossEventFrequency", "FinancialLoss"),
        ]
    )

    cpd_control = TabularCPD(
        variable="ControlEffectiveness",
        variable_card=3,
        values=[[0.25], [0.45], [0.30]],  # Low, Medium, High prior
        state_names=STATE_NAMES,
    )

    cpd_vuln = TabularCPD(
        variable="Vulnerability",
        variable_card=3,
        evidence=["ControlEffectiveness"],
        evidence_card=[3],
        values=[
            [0.05, 0.25, 0.55],  # P(Vuln=Low | Control=Low, Med, High)
            [0.25, 0.50, 0.35],  # P(Vuln=Medium | Control)
            [0.70, 0.25, 0.10],  # P(Vuln=High | Control)
        ],
        state_names=STATE_NAMES,
    )

    cpd_lef = TabularCPD(
        variable="LossEventFrequency",
        variable_card=3,
        evidence=["Vulnerability"],
        evidence_card=[3],
        values=[
            [0.60, 0.30, 0.08],
            [0.30, 0.50, 0.27],
            [0.10, 0.20, 0.65],
        ],
        state_names=STATE_NAMES,
    )

    cpd_loss = TabularCPD(
        variable="FinancialLoss",
        variable_card=4,
        evidence=["LossEventFrequency"],
        evidence_card=[3],
        values=[
            [0.50, 0.20, 0.05],
            [0.35, 0.45, 0.20],
            [0.10, 0.25, 0.45],
            [0.05, 0.10, 0.30],
        ],
        state_names=STATE_NAMES,
    )

    model.add_cpds(cpd_control, cpd_vuln, cpd_lef, cpd_loss)
    model.check_model()
    return model


@lru_cache(maxsize=1)
def get_inference_engine() -> VariableElimination:
    return VariableElimination(_build_model())


def aggregate_control_evidence(control_evidence: dict[str, str]) -> str:
    """
    Map per-control evidence (e.g. {"PAM": "Low", "MFA": "High"}) to a single
    ControlEffectiveness state for the Bayesian network.
    """
    if not control_evidence:
        return "Medium"

    scores = [
        CONTROL_EVIDENCE_SCORES.get(state, 0.5)
        for state in control_evidence.values()
    ]
    avg = sum(scores) / len(scores)

    if avg >= 0.78:
        return "High"
    if avg >= 0.42:
        return "Medium"
    return "Low"


def recalculate_ale(control_evidence: dict[str, str]) -> float:
    """
    Update posterior over FinancialLoss given new control evidence and return
    recalculated Expected Annual Loss. Different evidence produces different ALE.
    """
    engine = get_inference_engine()
    control_state = aggregate_control_evidence(control_evidence)

    result = engine.query(
        variables=["FinancialLoss"],
        evidence={"ControlEffectiveness": control_state},
    )

    expected_ale = 0.0
    for state in STATE_NAMES["FinancialLoss"]:
        prob = float(result.values[STATE_NAMES["FinancialLoss"].index(state)])
        expected_ale += prob * LOSS_STATE_VALUES[state]

    return round(expected_ale, 2)


def baseline_ale() -> float:
    """ALE with no evidence override (uses network prior)."""
    engine = get_inference_engine()
    result = engine.query(variables=["FinancialLoss"])
    expected_ale = 0.0
    for state in STATE_NAMES["FinancialLoss"]:
        prob = float(result.values[STATE_NAMES["FinancialLoss"].index(state)])
        expected_ale += prob * LOSS_STATE_VALUES[state]
    return round(expected_ale, 2)
