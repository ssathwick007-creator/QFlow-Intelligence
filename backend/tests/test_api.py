from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_api_health_and_queue():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"

    # Invalid input rejected with 422
    bad = client.post("/api/queue/calculate", json={"lambda_rate": -5, "mu_rate": 10, "c_servers": 2})
    assert bad.status_code == 422

    # Valid stable case
    ok = client.post("/api/queue/calculate", json={"lambda_rate": 24, "mu_rate": 10, "c_servers": 3})
    assert ok.status_code == 200
    data = ok.json()
    assert data["is_stable"] is True
    assert data["status"] == "HIGH_LOAD"

def test_api_linear_algebra_solver():
    sample = client.get("/api/linear-algebra/sample-problem").json()
    res = client.post("/api/linear-algebra/solve", json=sample)
    assert res.status_code == 200
    data = res.json()
    assert data["is_all_demand_satisfied"] is True
    assert len(data["allocation_vector"]) == 3
    assert all(s >= -1e-5 for s in data["slack_vector"])

def test_api_scenarios_and_reports():
    presets = client.get("/api/scenarios/presets").json()
    assert len(presets) >= 4
    cmp_res = client.post("/api/scenarios/compare", json={"scenarios": presets})
    assert cmp_res.status_code == 200
    cmp_data = cmp_res.json()
    assert len(cmp_data["results"]) == len(presets)
    assert len(cmp_data["insights"]) >= 1

    rep = client.post(
        "/api/reports/generate?scenario_title=Test&target_max_wait=3.0",
        json={"lambda_rate": 24, "mu_rate": 10, "c_servers": 3}
    )
    assert rep.status_code == 200
    assert rep.json()["optimizer_result"]["recommended_counters"] >= 4

    csv_res = client.post(
        "/api/reports/export-csv?target_max_wait=3.0",
        json={"lambda_rate": 24, "mu_rate": 10, "c_servers": 3}
    )
    assert csv_res.status_code == 200
    assert "QFLOW INTELLIGENCE" in csv_res.text
