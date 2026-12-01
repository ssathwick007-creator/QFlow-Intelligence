from app.models.schemas import OptimizerInput, OptimizerConstraints
from app.optimization.optimizer import run_resource_optimizer

def test_optimizer_recommends_additional_servers():
    # High demand requiring more servers to meet a 3-minute wait target
    inp = OptimizerInput(
        lambda_rate=24.0,
        mu_rate=10.0,
        current_counters=3,
        constraints=OptimizerConstraints(
            target_max_wait_time_minutes=3.0,
            max_acceptable_utilization_percent=80.0,
            min_servers=1,
            max_servers=10,
            cost_per_counter_hour=30.0,
            cost_per_customer_wait_hour=40.0,
            mode="MIN_RESOURCE"
        )
    )
    res = run_resource_optimizer(inp)
    
    assert res.recommended_counters >= 4
    assert res.recommended_metrics.is_stable is True
    assert res.recommended_metrics.wq_minutes <= 3.0
    assert res.waiting_time_reduction_percent > 0

def test_balanced_efficiency_never_recommends_unstable():
    # Demand 50/hr, mu 5/hr -> needs at least 11 counters. Test max_servers=6 in BALANCED_EFFICIENCY.
    inp = OptimizerInput(
        lambda_rate=50.0,
        mu_rate=5.0,
        current_counters=4,
        constraints=OptimizerConstraints(
            target_max_wait_time_minutes=5.0,
            max_acceptable_utilization_percent=85.0,
            min_servers=1,
            max_servers=6,
            cost_per_counter_hour=30.0,
            cost_per_customer_wait_hour=40.0,
            mode="BALANCED_EFFICIENCY"
        )
    )
    res = run_resource_optimizer(inp)
    assert res.recommended_counters >= 11
    assert res.recommended_metrics.is_stable is True
