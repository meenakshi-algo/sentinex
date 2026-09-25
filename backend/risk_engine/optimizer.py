"""Investment optimizer — 0/1 knapsack via OR-Tools."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class InvestmentOption:
    id: str
    name: str
    cost: float
    ale_reduction: float

    @property
    def rosi(self) -> float:
        if self.cost <= 0:
            return 0.0
        return self.ale_reduction / self.cost


@dataclass
class OptimizationResult:
    budget: float
    total_cost: float
    total_ale_reduction: float
    selected: list[InvestmentOption]
    efficient_frontier: list[dict[str, float]]


def _solve_knapsack(
    investments: list[InvestmentOption],
    budget: float,
) -> list[int]:
    """Return indices of selected investments maximizing ALE reduction within budget."""
    from ortools.algorithms.python import knapsack_solver

    if not investments or budget <= 0:
        return []

    costs = [int(round(inv.cost)) for inv in investments]
    values = [int(round(inv.ale_reduction)) for inv in investments]
    budget_int = int(round(budget))

    solver = knapsack_solver.KnapsackSolver(
        knapsack_solver.SolverType.KNAPSACK_MULTIDIMENSION_BRANCH_AND_BOUND_SOLVER,
        "CyberRiskOptimizer",
    )
    solver.init(values, [costs], [budget_int])
    solver.set_time_limit(5.0)
    solver.solve()

    if not solver.is_solution_optimal():
        return []

    packed = solver.best_solution_contains
    return [i for i in range(len(investments)) if packed(i)]


def build_efficient_frontier(
    investments: list[InvestmentOption],
) -> list[dict[str, float]]:
    """
    Cumulative cost vs cumulative ALE reduction sorted by ROSI (descending).
    """
    if not investments:
        return []

    sorted_inv = sorted(investments, key=lambda inv: inv.rosi, reverse=True)
    cumulative_cost = 0.0
    cumulative_reduction = 0.0
    frontier: list[dict[str, float]] = [
        {"cumulative_cost": 0.0, "cumulative_reduction": 0.0, "rosi": 0.0},
    ]

    for inv in sorted_inv:
        cumulative_cost += inv.cost
        cumulative_reduction += inv.ale_reduction
        frontier.append(
            {
                "cumulative_cost": round(cumulative_cost, 2),
                "cumulative_reduction": round(cumulative_reduction, 2),
                "rosi": round(inv.rosi, 4),
            }
        )

    return frontier


def optimize_investments(
    investments: list[InvestmentOption],
    budget: float,
) -> OptimizationResult:
    """
    Select the optimal investment subset maximizing total ALE reduction
    subject to budget constraint, plus the ROSI-sorted efficient frontier.
    """
    selected_indices = _solve_knapsack(investments, budget)
    selected = [investments[i] for i in selected_indices]
    total_cost = sum(inv.cost for inv in selected)
    total_reduction = sum(inv.ale_reduction for inv in selected)

    return OptimizationResult(
        budget=budget,
        total_cost=round(total_cost, 2),
        total_ale_reduction=round(total_reduction, 2),
        selected=selected,
        efficient_frontier=build_efficient_frontier(investments),
    )
