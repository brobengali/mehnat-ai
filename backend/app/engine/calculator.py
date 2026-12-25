from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP

from app.models.schemas import (
    ContradictionItem,
    ExtractedFact,
    FactFieldName,
    LedgerLineItem,
    VerificationStatus,
    WageLedger,
)

TWO_PLACES = Decimal("0.01")


def _q(val: Decimal) -> Decimal:
    return val.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def _format_inr(val: Decimal) -> str:
    """Format Decimal as Indian Rupee string (e.g., ₹24,500)."""
    rounded = _q(val)
    is_whole = rounded == rounded.to_integral_value()
    num = int(rounded) if is_whole else float(rounded)

    sign = "-" if num < 0 else ""
    abs_val = abs(rounded)
    whole_part = int(abs_val)
    frac_part = f"{abs_val - whole_part:.2f}"[1:] if not is_whole else ""

    s = str(whole_part)
    if len(s) > 3:
        last3 = s[-3:]
        rest = s[:-3]
        groups = []
        while len(rest) > 2:
            groups.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.insert(0, rest)
        formatted_int = ",".join(groups) + "," + last3
    else:
        formatted_int = s

    return f"{sign}₹{formatted_int}{frac_part}"


def _pick_single_value(
    facts: list[ExtractedFact],
    field_name: FactFieldName,
    contradictions: list[ContradictionItem],
) -> tuple[Decimal, VerificationStatus, list[str]]:
    """
    Pick the confirmed value for a single-value field.
    If there is an unresolved contradiction, use the highest-confidence non-rejected fact
    as a provisional preview while marking status as CONTRADICTED.
    """
    matching = [
        f
        for f in facts
        if f.field_name == field_name and f.verification_status != VerificationStatus.REJECTED
    ]
    if not matching:
        return Decimal("0"), VerificationStatus.NEEDS_CLARIFICATION, []

    contra = next(
        (c for c in contradictions if c.field_name == field_name and not c.resolved),
        None,
    )
    if contra is not None:
        # Prefer attendance register or highest-confidence fact for provisional display
        best = max(matching, key=lambda x: x.confidence)
        return best.value, VerificationStatus.CONTRADICTED, [f.id for f in matching]

    verified = [f for f in matching if f.verification_status == VerificationStatus.VERIFIED]
    chosen = verified if verified else matching
    return chosen[0].value, VerificationStatus.VERIFIED, [f.id for f in chosen]


def calculate_wage_ledger(
    facts: list[ExtractedFact],
    contradictions: list[ContradictionItem],
) -> WageLedger:
    """
    Deterministically calculate the worker's wage ledger from extracted facts.
    AI extracts facts; Python performs all financial arithmetic using Decimal.
    """
    unresolved_count = sum(1 for c in contradictions if not c.resolved)

    working_days, days_status, days_ids = _pick_single_value(
        facts, FactFieldName.WORKING_DAYS, contradictions
    )
    daily_wage, wage_status, wage_ids = _pick_single_value(
        facts, FactFieldName.DAILY_WAGE, contradictions
    )
    overtime_payment, ot_status, ot_ids = _pick_single_value(
        facts, FactFieldName.OVERTIME_PAYMENT, contradictions
    )
    confirmed_advance, adv_status, adv_ids = _pick_single_value(
        facts, FactFieldName.CONFIRMED_ADVANCE, contradictions
    )

    payment_facts = [
        f
        for f in facts
        if f.field_name == FactFieldName.PAYMENT_RECEIVED
        and f.verification_status != VerificationStatus.REJECTED
    ]
    payment_received = sum((f.value for f in payment_facts), Decimal("0"))
    payment_status = (
        VerificationStatus.VERIFIED if payment_facts else VerificationStatus.NEEDS_CLARIFICATION
    )
    payment_ids = [f.id for f in payment_facts]

    regular_earnings = _q(working_days * daily_wage)
    total_expected = _q(regular_earnings + overtime_payment)
    outstanding_amount = _q(total_expected - payment_received - confirmed_advance)

    regular_status = (
        VerificationStatus.VERIFIED
        if (days_status == VerificationStatus.VERIFIED and wage_status == VerificationStatus.VERIFIED)
        else VerificationStatus.CONTRADICTED
        if (days_status == VerificationStatus.CONTRADICTED or wage_status == VerificationStatus.CONTRADICTED)
        else VerificationStatus.NEEDS_CLARIFICATION
    )
    total_status = (
        VerificationStatus.VERIFIED
        if (regular_status == VerificationStatus.VERIFIED and ot_status == VerificationStatus.VERIFIED)
        else VerificationStatus.CONTRADICTED
        if (regular_status == VerificationStatus.CONTRADICTED or ot_status == VerificationStatus.CONTRADICTED)
        else VerificationStatus.NEEDS_CLARIFICATION
    )
    final_status = (
        VerificationStatus.VERIFIED
        if unresolved_count == 0 and total_status == VerificationStatus.VERIFIED
        else VerificationStatus.CONTRADICTED
        if unresolved_count > 0
        else VerificationStatus.NEEDS_CLARIFICATION
    )

    line_items = [
        LedgerLineItem(
            particular="Working days",
            field_key="working_days",
            amount_or_value=working_days,
            formatted_value=f"{int(working_days) if working_days == working_days.to_integral_value() else working_days}",
            is_currency=False,
            verification_status=days_status,
            supporting_fact_ids=days_ids,
            formula_note="Verified count of days worked",
        ),
        LedgerLineItem(
            particular="Agreed daily wage",
            field_key="daily_wage",
            amount_or_value=_q(daily_wage),
            formatted_value=_format_inr(daily_wage),
            is_currency=True,
            verification_status=wage_status,
            supporting_fact_ids=wage_ids,
            formula_note="Agreed rate per working day",
        ),
        LedgerLineItem(
            particular="Regular earnings",
            field_key="regular_earnings",
            amount_or_value=regular_earnings,
            formatted_value=_format_inr(regular_earnings),
            is_currency=True,
            verification_status=regular_status,
            supporting_fact_ids=days_ids + wage_ids,
            formula_note=f"{working_days:g} days × {_format_inr(daily_wage)}",
        ),
        LedgerLineItem(
            particular="Agreed overtime payment",
            field_key="overtime_payment",
            amount_or_value=_q(overtime_payment),
            formatted_value=_format_inr(overtime_payment),
            is_currency=True,
            verification_status=ot_status,
            supporting_fact_ids=ot_ids,
            formula_note="Confirmed overtime hours/shifts",
        ),
        LedgerLineItem(
            particular="Total expected payment",
            field_key="total_expected",
            amount_or_value=total_expected,
            formatted_value=_format_inr(total_expected),
            is_currency=True,
            verification_status=total_status,
            supporting_fact_ids=days_ids + wage_ids + ot_ids,
            formula_note=f"{_format_inr(regular_earnings)} + {_format_inr(overtime_payment)}",
        ),
        LedgerLineItem(
            particular="Payment received",
            field_key="payment_received",
            amount_or_value=_q(payment_received),
            formatted_value=_format_inr(payment_received),
            is_currency=True,
            verification_status=payment_status,
            supporting_fact_ids=payment_ids,
            formula_note=f"Sum of {len(payment_facts)} verified payment(s)",
        ),
        LedgerLineItem(
            particular="Confirmed advance",
            field_key="confirmed_advance",
            amount_or_value=_q(confirmed_advance),
            formatted_value=_format_inr(confirmed_advance),
            is_currency=True,
            verification_status=adv_status,
            supporting_fact_ids=adv_ids,
            formula_note="Advance deducted from total",
        ),
        LedgerLineItem(
            particular="Potential outstanding amount",
            field_key="outstanding_amount",
            amount_or_value=outstanding_amount,
            formatted_value=_format_inr(outstanding_amount),
            is_currency=True,
            verification_status=final_status,
            supporting_fact_ids=days_ids + wage_ids + ot_ids + payment_ids + adv_ids,
            formula_note=f"{_format_inr(total_expected)} − {_format_inr(payment_received)} − {_format_inr(confirmed_advance)}",
        ),
    ]

    return WageLedger(
        working_days=working_days,
        daily_wage_inr=_q(daily_wage),
        regular_earnings_inr=regular_earnings,
        overtime_payment_inr=_q(overtime_payment),
        total_expected_inr=total_expected,
        payment_received_inr=_q(payment_received),
        confirmed_advance_inr=_q(confirmed_advance),
        outstanding_amount_inr=outstanding_amount,
        status="finalized" if unresolved_count == 0 else "pending_clarification",
        unresolved_contradictions_count=unresolved_count,
        line_items=line_items,
    )


def generate_multilingual_explanations(ledger: WageLedger) -> tuple[str, str, str]:
    """Return spoken-friendly explanations in (Hindi, Kannada, English)."""
    outstanding_str = _format_inr(ledger.outstanding_amount_inr)
    total_str = _format_inr(ledger.total_expected_inr)
    received_str = _format_inr(ledger.payment_received_inr)

    if ledger.unresolved_contradictions_count > 0:
        hi = (
            f"Abhi aapke records mein {ledger.unresolved_contradictions_count} jaankari par matbhed hai. "
            f"Maujooda anuman ke hisaab se {outstanding_str} baaki dikh raha hai. "
            "Kripya pehle matbhed ki pushti karein taaki final hisaab ban sake."
        )
        kn = (
            f"ನಿಮ್ಮ ದಾಖಲೆಗಳಲ್ಲಿ {ledger.unresolved_contradictions_count} ವ್ಯತ್ಯಾಸಗಳು ಕಂಡುಬಂದಿವೆ. "
            f"ಪ್ರಸ್ತುತ ಅಂದಾಜಿನ ಪ್ರಕಾರ {outstanding_str} ಬಾಕಿ ಇದೆ. "
            "ಅಂತಿಮ ಲೆಕ್ಕಕ್ಕಾಗಿ ದಯವಿಟ್ಟು ಮೊದಲು ಮಾಹಿತಿಯನ್ನು ದೃಢೀಕರಿಸಿ."
        )
        en = (
            f"There is {ledger.unresolved_contradictions_count} unresolved discrepancy in your records. "
            f"Based on provisional figures, {outstanding_str} appears outstanding. "
            "Please confirm the conflicting details before finalizing."
        )
        return hi, kn, en

    if ledger.outstanding_amount_inr > Decimal("0"):
        hi = (
            f"Aapke records ke hisaab se {outstanding_str} ka payment abhi baaki dikh raha hai. "
            "Kya aap contractor ko payment reminder bhejna chahenge?"
        )
        kn = (
            f"ನಿಮ್ಮ ದಾಖಲೆಗಳ ಪ್ರಕಾರ {outstanding_str} ಪಾವತಿ ಇನ್ನೂ ಬಾಕಿ ಇದೆ (ಒಟ್ಟು {total_str}, ಪಾವತಿಸಿದ್ದು {received_str}). "
            "ನೀವು ಗುತ್ತಿಗೆದಾರರಿಗೆ ಪಾವತಿ ಜ್ಞಾಪನೆಯನ್ನು ಕಳುಹಿಸಲು ಬಯಸುವಿರಾ?"
        )
        en = (
            f"According to your verified records, {outstanding_str} is still outstanding "
            f"(out of {total_str} total expected). Would you like to send a payment reminder to the contractor?"
        )
    elif ledger.outstanding_amount_inr == Decimal("0"):
        hi = f"Aapke sabhi records ke hisaab se poora {total_str} ka hisaab barabar hai. Koi payment baaki nahi hai."
        kn = f"ನಿಮ್ಮ ಎಲ್ಲಾ ದಾಖಲೆಗಳ ಪ್ರಕಾರ ಒಟ್ಟು {total_str} ಪಾವತಿ ಸಂಪೂರ್ಣವಾಗಿದೆ. ಯಾವುದೇ ಬಾಕಿ ಇಲ್ಲ."
        en = f"According to your verified records, the full {total_str} has been settled with no outstanding balance."
    else:
        overpaid = _format_inr(abs(ledger.outstanding_amount_inr))
        hi = f"Aapke records ke hisaab se contractor ne {overpaid} zyada payment kiya hai."
        kn = f"ನಿಮ್ಮ ದಾಖಲೆಗಳ ಪ್ರಕಾರ ಗುತ್ತಿಗೆದಾರರು {overpaid} ಹೆಚ್ಚುವರಿ ಪಾವತಿ ಮಾಡಿದ್ದಾರೆ."
        en = f"According to your verified records, there is an overpayment of {overpaid}."

    return hi, kn, en
