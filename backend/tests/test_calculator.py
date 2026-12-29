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


def test_scenario_22_and_28_days():
    for days, expected_outstanding in [(Decimal("22"), Decimal("1100.00")), (Decimal("28"), Decimal("6200.00"))]:
        case = build_demo_case()
        contra_id = case.contradictions[0].id
        updated_facts, updated_contras = resolve_contradiction(
            case.facts, case.contradictions, contra_id, days, f"Confirmed {days} days"
        )
        ledger = calculate_wage_ledger(updated_facts, updated_contras)
        assert ledger.outstanding_amount_inr == expected_outstanding


def test_zero_balance_and_overpayment():
    from app.models.schemas import EvidenceSourceType, ExtractedFact, FactFieldName, LanguageCode, VerificationStatus

    def make_fact(fn, val):
        return ExtractedFact(
            id=f"f-{fn.value}-{val}",
            field_name=fn,
            label=fn.value,
            value=Decimal(val),
            unit="days" if fn == FactFieldName.WORKING_DAYS else "INR",
            source_id="s1",
            source_title="Test",
            source_type=EvidenceSourceType.SALARY_AGREEMENT,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="test",
            translated_excerpt="test",
            audio_timestamp_or_region="0",
            confidence=1.0,
            verification_status=VerificationStatus.VERIFIED,
        )

    # Zero balance: 10 * 500 = 5000, paid 5000 -> 0
    zero_ledger = calculate_wage_ledger(
        [
            make_fact(FactFieldName.WORKING_DAYS, "10"),
            make_fact(FactFieldName.DAILY_WAGE, "500"),
            make_fact(FactFieldName.PAYMENT_RECEIVED, "5000"),
        ],
        [],
    )
    assert zero_ledger.outstanding_amount_inr == Decimal("0.00")

    # Overpayment: 10 * 500 = 5000, paid 6000 -> -1000
    over_ledger = calculate_wage_ledger(
        [
            make_fact(FactFieldName.WORKING_DAYS, "10"),
            make_fact(FactFieldName.DAILY_WAGE, "500"),
            make_fact(FactFieldName.PAYMENT_RECEIVED, "6000"),
        ],
        [],
    )
    assert over_ledger.outstanding_amount_inr == Decimal("-1000.00")
    assert _format_inr(over_ledger.outstanding_amount_inr) == "-₹1,000"


def test_missing_daily_wage_never_shows_overpayment():
    from app.models.schemas import EvidenceSourceType, ExtractedFact, FactFieldName, LanguageCode, VerificationStatus

    def make_fact(fn, val):
        return ExtractedFact(
            id=f"f-{fn.value}-{val}",
            field_name=fn,
            label=fn.value,
            value=Decimal(val),
            unit="days" if fn == FactFieldName.WORKING_DAYS else "INR",
            source_id="s1",
            source_title="Test",
            source_type=EvidenceSourceType.SALARY_AGREEMENT,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="test",
            translated_excerpt="test",
            audio_timestamp_or_region="0",
            confidence=1.0,
            verification_status=VerificationStatus.VERIFIED,
        )

    ledger = calculate_wage_ledger(
        [
            make_fact(FactFieldName.WORKING_DAYS, "28"),
            make_fact(FactFieldName.OVERTIME_PAYMENT, "2400"),
            make_fact(FactFieldName.PAYMENT_RECEIVED, "18000"),
            make_fact(FactFieldName.CONFIRMED_ADVANCE, "2000"),
        ],
        [],
    )
    assert ledger.calculation_status == "insufficient_information"
    assert ledger.outstanding_amount_inr is None
    assert "daily_wage" in ledger.missing_required_fields


def test_indic_number_expressions():
    from app.services.extraction.indic_numbers import parse_indic_number_phrase

    assert parse_indic_number_phrase("850 rupaye daily") == Decimal("850")
    assert parse_indic_number_phrase("साढ़े आठ सौ रुपये") == Decimal("850")
    assert parse_indic_number_phrase("अठारह हज़ार") == Decimal("18000")
    assert parse_indic_number_phrase("एक लाख बीस हज़ार") == Decimal("120000")
    assert parse_indic_number_phrase("बारह हज़ार") == Decimal("12000")
    assert parse_indic_number_phrase("एक लाख बीस हज़ार") != parse_indic_number_phrase("बारह हज़ार")
