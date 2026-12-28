from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"


def test_demo_flow_resolve_and_explain():
    # Reset demo case
    reset_resp = client.post("/api/cases/demo/reset")
    assert reset_resp.status_code == 200
    case = reset_resp.json()
    assert case["ledger"]["status"] == "pending_clarification"
    contra_id = case["contradictions"][0]["id"]

    # Resolve working days to 26
    resolve_resp = client.post(
        f"/api/cases/{case['case_id']}/resolve-contradiction",
        json={
            "contradiction_id": contra_id,
            "confirmed_value": 26,
            "resolution_note": "Confirmed 26 days from site register",
        },
    )
    assert resolve_resp.status_code == 200
    resolved = resolve_resp.json()
    assert resolved["ledger"]["status"] == "finalized"
    assert float(resolved["ledger"]["outstanding_amount_inr"]) == 4500.0

    # Check Hindi explanation
    explain_resp = client.post(
        f"/api/cases/{case['case_id']}/explain",
        json={"language": "hi-IN"},
    )
    assert explain_resp.status_code == 200
    exp = explain_resp.json()
    assert "₹4,500" in exp["text"]

    # Check contractor reminder
    rem_resp = client.get(f"/api/cases/{case['case_id']}/reminder")
    assert rem_resp.status_code == 200
    rem = rem_resp.json()
    assert float(rem["outstanding_amount_inr"]) == 4500.0
    assert "₹4,500" in rem["message_contractor_lang"]


def test_prism_triage_endpoint():
    client.post("/api/cases/demo/reset")
    resp = client.post("/api/cases/case-bengaluru-nov-2026/prism-triage")
    assert resp.status_code == 200
    data = resp.json()
    assert data["model"] == "sarvam-prism"
    assert len(data["options"]) == 3
    assert float(data["recommended_value"]) == 26.0


def test_submit_additional_upi_evidence():
    client.post("/api/cases/demo/reset")
    resp = client.post(
        "/api/cases/case-bengaluru-nov-2026/evidence",
        json={
            "source_type": "payment_screenshot",
            "title": "UPI Payment #4 (GPay)",
            "submitted_by": "Ramesh Kumar",
            "language": "en-IN",
            "raw_text": "Paid to Ramesh Kumar UPI ₹1,500 Ref 998877",
            "audio_timestamp_or_region": "Amount Header",
        },
    )
    assert resp.status_code == 200
    updated = resp.json()
    # 18,000 + 1,500 = 19,500 received
    assert float(updated["ledger"]["payment_received_inr"]) == 19500.0


def test_multilingual_explain_endpoints():
    client.post("/api/cases/demo/reset")
    for lang in ("ta-IN", "bn-IN", "mr-IN", "as-IN"):
        resp = client.post(
            "/api/cases/case-bengaluru-nov-2026/explain",
            json={"language": lang},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["language"] == lang
        assert data["text"]

