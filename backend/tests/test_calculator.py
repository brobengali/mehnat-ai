from decimal import Decimal

from app.engine.calculator import _format_inr, calculate_wage_ledger
from app.engine.contradiction import resolve_contradiction
from app.services.demo_data import build_demo_case


def test_inr_formatting():
    assert _format_inr(Decimal("850")) == "₹850"
    assert _format_inr(Decimal("22100")) == "₹22,100"
    assert _format_inr(Decimal("124500")) == "₹1,24,500"


def test_demo_case_starts_pending_clarification():
    case = build_demo_case()
    assert case.ledger.status == "pending_clarification"
    assert case.ledger.unresolved_contradictions_count == 1
    assert len(case.contradictions) == 1
    assert case.contradictions[0].field_name.value == "working_days"


def test_deterministic_calculation_after_resolution():
    case = build_demo_case()
    contra_id = case.contradictions[0].id
    updated_facts, updated_contras = resolve_contradiction(
        case.facts,
        case.contradictions,
        contra_id,
        Decimal("26"),
        "Confirmed from handwritten attendance register",
    )
    ledger = calculate_wage_ledger(updated_facts, updated_contras)

    assert ledger.status == "finalized"
    assert ledger.unresolved_contradictions_count == 0
    assert ledger.working_days == Decimal("26")
    assert ledger.daily_wage_inr == Decimal("850.00")
    assert ledger.regular_earnings_inr == Decimal("22100.00")
    assert ledger.overtime_payment_inr == Decimal("2400.00")
    assert ledger.total_expected_inr == Decimal("24500.00")
    assert ledger.payment_received_inr == Decimal("18000.00")
    assert ledger.confirmed_advance_inr == Decimal("2000.00")
    assert ledger.outstanding_amount_inr == Decimal("4500.00")
