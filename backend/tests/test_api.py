"""API integration tests — endpoints return real computed data."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_risk_summary():
    r = client.get("/api/risk/summary")
    assert r.status_code == 200
    data = r.json()
    assert data["ale"] > 0
    assert data["var_95"] > data["ale"] * 0.5
    assert data["critical_vuln_count"] > 0
    assert len(data["trend_12m"]) == 12
    assert len(data["loss_exceedance_curve"]) > 0


def test_risk_drivers():
    r = client.get("/api/risk/drivers")
    assert r.status_code == 200
    data = r.json()
    assert data["total_ale"] > 0
    assert len(data["drivers"]) == 6
    shap_sum = sum(d["shapley_value"] for d in data["drivers"])
    assert abs(shap_sum - data["total_ale"]) < data["total_ale"] * 0.1


def test_asset_graph():
    r = client.get("/api/assets/graph")
    assert r.status_code == 200
    data = r.json()
    assert len(data["nodes"]) >= 12
    assert len(data["edges"]) > 0
    assert any(n["chokepoint"] for n in data["nodes"])


def test_simulate():
    r = client.post("/api/simulate", json={
        "mfa_coverage": 90,
        "patch_sla_days": 14,
        "edr_coverage": 85,
        "budget": 500000,
    })
    assert r.status_code == 200
    data = r.json()
    assert data["projected_ale"] > 0
    assert data["risk_score"] > 0

    r2 = client.post("/api/simulate", json={
        "mfa_coverage": 30,
        "patch_sla_days": 90,
        "edr_coverage": 40,
        "budget": 500000,
    })
    assert r2.json()["projected_ale"] > data["projected_ale"]


def test_optimize():
    r = client.post("/api/optimize", json={"budget": 500000})
    assert r.status_code == 200
    data = r.json()
    assert data["total_cost"] <= 500000 + 1
    assert len(data["efficient_frontier"]) > 0
    assert len(data["all_investments"]) > 0


def test_grc_controls():
    r = client.get("/api/grc/controls")
    assert r.status_code == 200
    assert len(r.json()) == 6


def test_evidence_feed():
    r = client.get("/api/grc/evidence-feed")
    assert r.status_code == 200
    assert len(r.json()) > 0


def test_compliance_frameworks():
    r = client.get("/api/compliance/frameworks")
    assert r.status_code == 200
    fws = r.json()["frameworks"]
    assert len(fws) == 4
    assert all(f["coverage_pct"] >= 0 for f in fws)


def test_risk_acceptances_crud():
    r = client.get("/api/risk-acceptances")
    assert r.status_code == 200
    initial = len(r.json())

    r2 = client.post("/api/risk-acceptances", json={
        "description": "Test acceptance for API validation",
        "owner": "CISO Office",
        "approval_chain": ["Security Architect", "CISO"],
        "expiry_date": "2026-12-31",
        "status": "pending",
    })
    assert r2.status_code == 201

    r3 = client.get("/api/risk-acceptances")
    assert len(r3.json()) == initial + 1


def test_copilot_ask():
    r = client.post("/api/copilot/ask", json={
        "question": "What is our current ALE and top risk driver?",
    })
    assert r.status_code == 200
    data = r.json()
    assert len(data["answer"]) > 20
    assert data["grounded"] is True
