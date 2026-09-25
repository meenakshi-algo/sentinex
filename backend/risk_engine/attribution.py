"""Shapley attribution decomposing enterprise ALE across risk drivers."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import shap

DRIVER_NAMES: list[str] = [
    "unpatched_cves",
    "third_party_access",
    "iam_sprawl",
    "legacy_interfaces",
    "phishing_susceptible_endpoints",
    "cloud_misconfiguration",
]

# Relative contribution weights (sum to 1.0) — used in the FAIR proxy model
DRIVER_WEIGHTS = np.array([0.22, 0.18, 0.16, 0.14, 0.15, 0.15], dtype=float)


@dataclass
class DriverAttribution:
    driver: str
    shapley_value: float
    percentage: float


@dataclass
class AttributionResult:
    total_ale: float
    drivers: list[DriverAttribution]


def ale_from_driver_vector(driver_scores: np.ndarray) -> float:
    """
    FAIR-inspired proxy: ALE grows with normalized driver exposure scores (0–100).
    Used as the explainable model for SHAP attribution.
    """
    scores = np.clip(driver_scores, 0.0, 100.0)
    normalized = scores / 100.0
    interaction = 1.0 + 0.15 * float(np.std(normalized))
    base_ale = 650_000.0
    driver_component = float(np.dot(normalized, DRIVER_WEIGHTS)) * 8_500_000.0
    return base_ale + driver_component * interaction


def compute_driver_attribution(
    driver_scores: dict[str, float] | None = None,
    background_samples: int = 80,
    seed: int = 42,
) -> AttributionResult:
    """
    Compute Shapley values decomposing total ALE across the six risk drivers.
    Uses KernelExplainer against the FAIR proxy function.
    """
    if driver_scores is None:
        driver_scores = {
            "unpatched_cves": 72.0,
            "third_party_access": 58.0,
            "iam_sprawl": 65.0,
            "legacy_interfaces": 48.0,
            "phishing_susceptible_endpoints": 55.0,
            "cloud_misconfiguration": 61.0,
        }

    rng = np.random.default_rng(seed)
    background = rng.uniform(20.0, 80.0, size=(background_samples, len(DRIVER_NAMES)))

    def model_fn(x: np.ndarray) -> np.ndarray:
        x = np.atleast_2d(x)
        return np.array([ale_from_driver_vector(row) for row in x])

    explainer = shap.KernelExplainer(model_fn, background)
    instance = np.array([[driver_scores[name] for name in DRIVER_NAMES]])
    shap_values = explainer.shap_values(instance, nsamples=200, silent=True)

    if isinstance(shap_values, list):
        shap_values = shap_values[0]

    shap_array = np.array(shap_values).flatten()
    total_ale = ale_from_driver_vector(instance[0])
    shap_sum = float(np.sum(shap_array))

    # Scale SHAP values so they sum exactly to total ALE (baseline + contributions)
    if abs(shap_sum) > 1e-6:
        scale = total_ale / shap_sum
        shap_array = shap_array * scale
    else:
        shap_array = np.full(len(DRIVER_NAMES), total_ale / len(DRIVER_NAMES))

    drivers: list[DriverAttribution] = []
    for i, name in enumerate(DRIVER_NAMES):
        value = float(shap_array[i])
        pct = (value / total_ale * 100.0) if total_ale > 0 else 0.0
        drivers.append(
            DriverAttribution(
                driver=name,
                shapley_value=round(value, 2),
                percentage=round(pct, 2),
            )
        )

    drivers.sort(key=lambda d: d.shapley_value, reverse=True)

    return AttributionResult(
        total_ale=round(total_ale, 2),
        drivers=drivers,
    )
