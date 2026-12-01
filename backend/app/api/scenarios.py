from fastapi import APIRouter
from typing import List
from ..models.schemas import (
    ScenarioConfig,
    ScenarioComparisonRequest,
    ScenarioComparisonResponse,
    ScenarioComparisonItem,
    QueueParameters
)
from ..queueing.mmc import compute_mmc_metrics

router = APIRouter(prefix="/scenarios", tags=["Scenario Lab"])

PRESET_SCENARIOS: List[ScenarioConfig] = [
    ScenarioConfig(
        id="scenario-baseline",
        name="Metropolitan Bank - Morning Peak",
        description="Peak arrival demand with 3 standard teller counters.",
        lambda_rate=24.0,
        mu_rate=10.0,
        c_servers=3,
        cost_per_counter=30.0
    ),
    ScenarioConfig(
        id="scenario-optimized",
        name="Metropolitan Bank - Optimized Allocation",
        description="Same peak demand with 1 additional dynamic counter added.",
        lambda_rate=24.0,
        mu_rate=10.0,
        c_servers=4,
        cost_per_counter=30.0
    ),
    ScenarioConfig(
        id="scenario-hospital",
        name="Hospital Emergency Triage",
        description="Emergency patient walk-in triage with 4 medical evaluation bays.",
        lambda_rate=18.0,
        mu_rate=6.0,
        c_servers=4,
        cost_per_counter=55.0
    ),
    ScenarioConfig(
        id="scenario-dmv",
        name="Public Licensing Bureau",
        description="High volume citizen services during lunch rush.",
        lambda_rate=45.0,
        mu_rate=8.0,
        c_servers=6,
        cost_per_counter=25.0
    )
]

@router.get("/presets", response_model=List[ScenarioConfig])
def get_preset_scenarios():
    return PRESET_SCENARIOS

@router.post("/compare", response_model=ScenarioComparisonResponse)
def compare_scenarios(req: ScenarioComparisonRequest):
    if not req.scenarios:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="At least one scenario is required for comparison.")

    items: List[ScenarioComparisonItem] = []
    
    for sc in req.scenarios:
        if sc.lambda_rate <= 0 or sc.mu_rate <= 0 or sc.c_servers < 1:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail=f"Scenario '{sc.name}' has invalid rates or server count.")
        params = QueueParameters(
            lambda_rate=sc.lambda_rate,
            mu_rate=sc.mu_rate,
            c_servers=sc.c_servers
        )
        m = compute_mmc_metrics(params)
        hourly_cost = sc.c_servers * sc.cost_per_counter
        
        # Relative score: lower wait time and reasonable utilization give higher score
        if m.is_stable and m.wq_minutes is not None:
            # Score formula: base 100 - wait_penalty - cost_factor
            score = max(0.0, 100.0 - (m.wq_minutes * 3.0) - (hourly_cost * 0.1))
        else:
            score = 0.0

        items.append(ScenarioComparisonItem(
            scenario=sc,
            metrics=m,
            hourly_operating_cost=round(hourly_cost, 2),
            relative_performance_score=round(score, 1)
        ))

    # Find bests
    stable_items = [it for it in items if it.metrics.is_stable and it.metrics.wq_minutes is not None]
    
    best_wait_item = min(stable_items, key=lambda x: x.metrics.wq_minutes) if stable_items else items[0]
    best_wait_id = best_wait_item.scenario.id
    
    # Best utilization: closest to 75-80% ideal target
    best_util_item = min(
        stable_items,
        key=lambda x: abs(x.metrics.traffic_intensity_percent - 78.0)
    ) if stable_items else items[0]
    best_util_id = best_util_item.scenario.id

    best_cost_item = min(items, key=lambda x: x.hourly_operating_cost)
    best_cost_id = best_cost_item.scenario.id

    insights = []
    unstable_items = [it for it in items if not it.metrics.is_stable]
    if unstable_items:
        names = ", ".join(f"'{u.scenario.name}'" for u in unstable_items)
        insights.append(
            f"STABILITY ALERT: {names} exceed steady-state capacity (rho >= 1.0) and will accumulate unbounded queues."
        )

    if len(items) >= 2:
        s0 = items[0]
        if len(stable_items) >= 2:
            worst_wait = max(stable_items, key=lambda x: x.metrics.wq_minutes)
            if best_wait_item.scenario.id != worst_wait.scenario.id and worst_wait.metrics.wq_minutes > 0:
                delta_wait = worst_wait.metrics.wq_minutes - best_wait_item.metrics.wq_minutes
                pct_impr = (delta_wait / worst_wait.metrics.wq_minutes) * 100.0
                insights.append(
                    f"'{best_wait_item.scenario.name}' achieves the lowest waiting delay at {best_wait_item.metrics.wq_minutes:.2f} min — "
                    f"{pct_impr:.1f}% faster ({delta_wait:.2f} min saved) than '{worst_wait.scenario.name}'."
                )
        elif not s0.metrics.is_stable and stable_items:
            insights.append(
                f"'{stable_items[0].scenario.name}' successfully stabilizes demand relative to overloaded baseline '{s0.scenario.name}'."
            )

        top_score = max(items, key=lambda x: x.relative_performance_score)
        if top_score.relative_performance_score > 0:
            insights.append(
                f"'{top_score.scenario.name}' leads overall operational efficiency (Score: {top_score.relative_performance_score:.1f}/100, "
                f"Cost: ${top_score.hourly_operating_cost:.0f}/hr, Utilization: {top_score.metrics.traffic_intensity_percent:.1f}%)."
            )

    return ScenarioComparisonResponse(
        results=items,
        best_wait_time_scenario_id=best_wait_id,
        best_utilization_scenario_id=best_util_id,
        best_cost_scenario_id=best_cost_id,
        insights=insights
    )
