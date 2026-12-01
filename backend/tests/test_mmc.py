import math
from app.models.schemas import QueueParameters
from app.queueing.mmc import compute_mmc_metrics

def test_mm1_exact_values():
    # lambda = 2, mu = 3, c = 1
    params = QueueParameters(lambda_rate=2.0, mu_rate=3.0, c_servers=1)
    res = compute_mmc_metrics(params)
    
    assert res.is_stable is True
    assert res.status == "STABLE"
    assert math.isclose(res.traffic_intensity, 2.0/3.0, rel_tol=1e-4)
    assert math.isclose(res.p0, 1.0/3.0, rel_tol=1e-4)
    assert math.isclose(res.erlang_c, 2.0/3.0, rel_tol=1e-4)
    assert math.isclose(res.lq, 4.0/3.0, rel_tol=1e-4)
    assert math.isclose(res.wq_hours, 2.0/3.0, rel_tol=1e-4)
    assert math.isclose(res.wq_minutes, 40.0, rel_tol=1e-4)
    assert math.isclose(res.w_hours, 1.0, rel_tol=1e-4)
    assert math.isclose(res.w_minutes, 60.0, rel_tol=1e-4)
    assert math.isclose(res.l, 2.0, rel_tol=1e-4)

def test_mm2_exact_values():
    # lambda = 4, mu = 3, c = 2
    params = QueueParameters(lambda_rate=4.0, mu_rate=3.0, c_servers=2)
    res = compute_mmc_metrics(params)
    
    assert res.is_stable is True
    assert math.isclose(res.traffic_intensity, 2.0/3.0, rel_tol=1e-4)
    assert math.isclose(res.p0, 0.20, rel_tol=1e-4)
    assert math.isclose(res.erlang_c, 8.0/15.0, rel_tol=1e-4)
    assert math.isclose(res.lq, 16.0/15.0, rel_tol=1e-4)
    assert math.isclose(res.wq_minutes, 16.0, rel_tol=1e-4)
    assert math.isclose(res.w_minutes, 36.0, rel_tol=1e-4)
    assert math.isclose(res.l, 2.4, rel_tol=1e-4)

def test_unstable_system():
    # lambda = 10, mu = 4, c = 2 -> aggregate capacity 8 < 10
    params = QueueParameters(lambda_rate=10.0, mu_rate=4.0, c_servers=2)
    res = compute_mmc_metrics(params)
    
    assert res.is_stable is False
    assert res.status == "UNSTABLE"
    assert res.p0 is None
    assert res.wq_minutes is None
    assert res.min_servers_needed == 3
    assert math.isclose(res.deficit_rate, 2.0, rel_tol=1e-4)
    assert "UNSTABLE SYSTEM" in res.stability_message

def test_capstone_sample_case():
    # 24 cust/hr, 10 cust/hr/server, 3 servers vs 4 servers
    p3 = QueueParameters(lambda_rate=24.0, mu_rate=10.0, c_servers=3)
    r3 = compute_mmc_metrics(p3)
    assert r3.is_stable is True
    assert math.isclose(r3.traffic_intensity, 0.8, rel_tol=1e-3)
    assert r3.status == "HIGH_LOAD"

    p4 = QueueParameters(lambda_rate=24.0, mu_rate=10.0, c_servers=4)
    r4 = compute_mmc_metrics(p4)
    assert r4.is_stable is True
    assert math.isclose(r4.traffic_intensity, 0.6, rel_tol=1e-3)
    assert r4.status == "STABLE"
    assert r4.wq_minutes < r3.wq_minutes

def test_littles_law_and_large_c_stability():
    # Large c = 180 would overflow naive math.factorial(180)
    p = QueueParameters(lambda_rate=165.0, mu_rate=1.0, c_servers=180)
    res = compute_mmc_metrics(p)
    assert res.is_stable is True
    assert 0.0 <= res.p0 <= 1.0
    assert 0.0 <= res.erlang_c <= 1.0
    # Verify Little's Law: L = lambda * W and Lq = lambda * Wq
    assert math.isclose(res.lq, res.lambda_rate * res.wq_hours, rel_tol=1e-3, abs_tol=1e-3)
    assert math.isclose(res.l, res.lambda_rate * res.w_hours, rel_tol=1e-3, abs_tol=1e-3)
    # Verify L = Lq + a
    assert math.isclose(res.l, res.lq + res.offered_load, rel_tol=1e-3, abs_tol=1e-3)
