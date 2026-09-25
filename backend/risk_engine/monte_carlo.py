"""Monte Carlo simulation for loss distribution and Value at Risk."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from risk_engine.fair import AssetInput, calculate_asset_risk


@dataclass
class MonteCarloResult:
    trials: int
    loss_samples: np.ndarray
    mean_loss: float
    var_95: float
    loss_exceedance_curve: list[dict[str, float]]


def _pert_samples(
    rng: np.random.Generator,
    size: int,
    low: float,
    mode: float,
    high: float,
) -> np.ndarray:
    """Sample from a PERT-like distribution using beta parameterization."""
    if high <= low:
        return np.full(size, mode)
    alpha = 1.0 + 4.0 * (mode - low) / (high - low)
    beta = 1.0 + 4.0 * (high - mode) / (high - low)
    beta_samples = rng.beta(alpha, beta, size=size)
    return low + beta_samples * (high - low)


def run_monte_carlo(
    assets: list[AssetInput],
    trials: int = 10_000,
    seed: int | None = 42,
) -> MonteCarloResult:
    """
    Sample LEF and loss magnitude from probability distributions parameterized
    by FAIR point estimates, returning VaR95 and a loss-exceedance curve.
    """
    if not assets:
        empty = np.zeros(trials)
        curve = _build_exceedance_curve(empty)
        return MonteCarloResult(
            trials=trials,
            loss_samples=empty,
            mean_loss=0.0,
            var_95=0.0,
            loss_exceedance_curve=curve,
        )

    asset_results = [calculate_asset_risk(asset) for asset in assets]
    base_lef = float(np.mean([r.loss_event_frequency for r in asset_results]))
    base_magnitude = float(np.mean([r.loss_magnitude for r in asset_results]))

    rng = np.random.default_rng(seed)

    lef_low = max(1e-4, base_lef * 0.35)
    lef_high = base_lef * 2.2
    lef_samples = _pert_samples(rng, trials, lef_low, base_lef, lef_high)

    mag_low = max(1.0, base_magnitude * 0.45)
    mag_high = base_magnitude * 2.8
    mag_samples = _pert_samples(rng, trials, mag_low, base_magnitude, mag_high)

    # Lognormal overlay adds tail risk beyond PERT central tendency
    lef_noise = rng.lognormal(mean=0.0, sigma=0.18, size=trials)
    mag_noise = rng.lognormal(mean=0.0, sigma=0.22, size=trials)

    loss_samples = np.maximum(0.0, lef_samples * lef_noise * mag_samples * mag_noise)
    mean_loss = float(np.mean(loss_samples))
    var_95 = float(np.percentile(loss_samples, 95))

    return MonteCarloResult(
        trials=trials,
        loss_samples=loss_samples,
        mean_loss=mean_loss,
        var_95=var_95,
        loss_exceedance_curve=_build_exceedance_curve(loss_samples),
    )


def _build_exceedance_curve(
    loss_samples: np.ndarray,
    points: int = 25,
) -> list[dict[str, float]]:
    """Return {loss_threshold, probability_of_exceeding} pairs."""
    if loss_samples.size == 0:
        return []

    max_loss = float(np.max(loss_samples))
    if max_loss <= 0:
        return [{"loss_threshold": 0.0, "probability_of_exceeding": 0.0}]

    thresholds = np.linspace(0.0, max_loss, points)
    curve: list[dict[str, float]] = []
    for threshold in thresholds:
        prob = float(np.mean(loss_samples > threshold))
        curve.append(
            {
                "loss_threshold": round(float(threshold), 2),
                "probability_of_exceeding": round(prob, 6),
            }
        )
    return curve
