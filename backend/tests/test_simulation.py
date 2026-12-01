from app.models.schemas import SimulationConfig
from app.simulation.des import run_discrete_event_simulation

def test_des_simulation_runs():
    config = SimulationConfig(
        lambda_rate=24.0,
        mu_rate=10.0,
        c_servers=3,
        duration_minutes=120.0,
        seed=42,
        poisson_arrivals=True,
        exponential_service=True
    )
    res = run_discrete_event_simulation(config)
    
    assert res.total_customers_arrived > 0
    assert res.total_customers_served > 0
    assert len(res.counter_stats) == 3
    assert len(res.time_series) > 10
    assert res.simulated_avg_waiting_time_minutes >= 0
    assert res.theoretical_metrics is not None
    assert res.theoretical_metrics.is_stable is True
    # Conservation invariant: sum of per-counter completions equals total departures
    assert sum(c.customers_served for c in res.counter_stats) == res.total_customers_served
    # Bounded utilization invariant: busy time per counter cannot exceed duration
    assert all(0.0 <= c.utilization_percent <= 100.0 for c in res.counter_stats)
    assert all(c.total_busy_time <= 120.0 for c in res.counter_stats)
