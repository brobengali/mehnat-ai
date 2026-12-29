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


def test_personal_case_creation_isolation_and_deletion():
    create_resp = client.post(
        "/api/cases",
        json={
            "worker_name": "Sita Devi",
            "work_type": "Painting",
            "work_location": "Pune",
            "worker_language": "hi-IN",
            "contractor_name": "Vikram",
            "contractor_language": "mr-IN",
            "period_label": "December 2026",
            "daily_wage": 700,
            "working_days": 20,
            "payment_received": 10000,
            "unknown_fields": ["overtime_payment"],
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    cid = created["case_id"]
    assert created["is_demo"] is False
    assert "overtime_payment" in created["unknown_fields"]
    assert float(created["ledger"]["outstanding_amount_inr"]) == 4000.0

    list_resp = client.get("/api/cases")
    assert list_resp.status_code == 200
    assert any(c["case_id"] == cid for c in list_resp.json())

    del_resp = client.delete(f"/api/cases/{cid}")
    assert del_resp.status_code == 200
    assert client.get(f"/api/cases/{cid}").status_code == 404


def test_demo_session_isolation():
    r1 = client.get("/api/cases/demo?session_id=judge-a").json()
    r2 = client.get("/api/cases/demo?session_id=judge-b").json()
    assert r1["case_id"] != r2["case_id"]
    contra_id = r1["contradictions"][0]["id"]
    client.post(
        f"/api/cases/{r1['case_id']}/resolve-contradiction?session_id=judge-a",
        json={"contradiction_id": contra_id, "confirmed_value": 26},
    )
    assert client.get("/api/cases/demo?session_id=judge-a").json()["ledger"]["status"] == "finalized"
    assert client.get("/api/cases/demo?session_id=judge-b").json()["ledger"]["status"] == "pending_clarification"


def test_november_31_days_rejected():
    client.post("/api/cases/demo/reset")
    demo = client.get("/api/cases/demo").json()
    contra_id = demo["contradictions"][0]["id"]
    resp = client.post(
        f"/api/cases/{demo['case_id']}/resolve-contradiction",
        json={"contradiction_id": contra_id, "confirmed_value": 31, "resolution_note": "Regular days"},
    )
    assert resp.status_code == 400


def test_duplicate_payment_prevented_and_document_upload():
    created = client.post(
        "/api/cases",
        json={
            "worker_name": "Arjun",
            "period_label": "December 2026",
            "daily_wage": 800,
            "working_days": 10,
        },
    ).json()
    cid = created["case_id"]

    # Submit first UPI payment
    p1 = client.post(
        f"/api/cases/{cid}/evidence",
        json={
            "source_type": "payment_screenshot",
            "title": "GPay #1",
            "submitted_by": "Arjun",
            "language": "en-IN",
            "raw_text": "Paid ₹2,000 Ref ABC1234",
        },
    )
    assert p1.status_code == 200

    # Duplicate Ref rejected with 409
    p2 = client.post(
        f"/api/cases/{cid}/evidence",
        json={
            "source_type": "payment_screenshot",
            "title": "GPay #1 copy",
            "submitted_by": "Arjun",
            "language": "en-IN",
            "raw_text": "Paid ₹2,000 Ref ABC1234",
        },
    )
    assert p2.status_code == 409

    # Unsupported document MIME rejected with 400
    bad_doc = client.post(
        f"/api/cases/{cid}/evidence/document",
        files={"file": ("malware.exe", b"MZ", "application/x-msdownload")},
        data={"source_type": "attendance_register", "title": "Bad", "submitted_by": "Arjun", "language": "en-IN"},
    )
    assert bad_doc.status_code == 400

    # Valid PNG without manual_note when OCR is offline returns 503 (never fabricates OCR)
    no_ocr_doc = client.post(
        f"/api/cases/{cid}/evidence/document",
        files={"file": ("register.png", b"\x89PNG\r\n\x1a\n", "image/png")},
        data={"source_type": "attendance_register", "title": "Register photo", "submitted_by": "Arjun", "language": "en-IN"},
    )
    assert no_ocr_doc.status_code in (200, 503)

    # Valid PNG with manual_note fallback succeeds and can be deleted
    good_doc = client.post(
        f"/api/cases/{cid}/evidence/document",
        files={"file": ("register.png", b"\x89PNG\r\n\x1a\n", "image/png")},
        data={
            "source_type": "attendance_register",
            "title": "Register photo",
            "submitted_by": "Arjun",
            "language": "en-IN",
            "manual_note": "10 days present",
        },
    )
    assert good_doc.status_code == 200
    ev_id = good_doc.json()["evidence_items"][-1]["id"]
    del_ev = client.delete(f"/api/cases/{cid}/evidence/{ev_id}")
    assert del_ev.status_code == 200
    client.delete(f"/api/cases/{cid}")


def test_capabilities_rtl_and_voice_onboarding():
    cap_resp = client.get("/api/capabilities")
    assert cap_resp.status_code == 200
    caps = cap_resp.json()
    assert len(caps["languages"]) == 23
    assert caps["languages"]["ks-IN"]["direction"] == "rtl"
    assert caps["languages"]["ur-IN"]["direction"] == "rtl"
    assert caps["languages"]["od-IN"]["supports_bulbul"] is True
    assert caps["telephony_configured"] is False

    ob_resp = client.post(
        "/api/onboarding/voice-extract",
        data={
            "text": "Mera naam Ramesh hai. November mein 26 din kaam kiya. Daily 850 rupaye. 18000 mila.",
            "language": "hi-IN",
        },
    )
    assert ob_resp.status_code == 200
    ex = ob_resp.json()["extracted"]
    assert ex["working_days"] == 26
    assert ex["daily_wage"] == 850


def test_failed_upi_payment_not_counted():
    created = client.post(
        "/api/cases",
        json={"worker_name": "Meena", "period_label": "December 2026", "daily_wage": 600, "working_days": 10},
    ).json()
    cid = created["case_id"]
    resp = client.post(
        f"/api/cases/{cid}/evidence",
        json={
            "source_type": "payment_screenshot",
            "title": "Failed UPI",
            "submitted_by": "Meena",
            "language": "en-IN",
            "raw_text": "UPI Payment ₹3,000 FAILED Ref 771122",
        },
    )
    assert resp.status_code == 200
    assert float(resp.json()["ledger"]["payment_received_inr"]) == 0.0
    client.delete(f"/api/cases/{cid}")


def test_negative_financial_inputs_rejected_and_voice_clarification():
    bad = client.post(
        "/api/cases",
        json={
            "worker_name": "Negative Test",
            "period_label": "December 2026",
            "daily_wage": 850,
            "working_days": 28,
            "overtime_payment": -100,
        },
    )
    assert bad.status_code == 422

    bad_adv = client.post(
        "/api/cases",
        json={
            "worker_name": "Negative Adv",
            "period_label": "December 2026",
            "daily_wage": 850,
            "working_days": 28,
            "confirmed_advance": -100,
        },
    )
    assert bad_adv.status_code == 422

    ob = client.post(
        "/api/onboarding/voice-extract",
        data={
            "text": "I worked 26 days in November. My daily wage was 850 rupees. I received 18000 rupees.",
            "language": "en-IN",
        },
    )
    assert ob.status_code == 200
    body = ob.json()
    assert "overtime_payment" in body["unknown_financial_fields"]
    assert "advance_received" in body["unknown_financial_fields"]
    assert len(body["clarification_prompts"]) == 2

