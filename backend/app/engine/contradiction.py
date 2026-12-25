from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Iterable

from app.models.schemas import (
    ContradictionItem,
    ExtractedFact,
    FactFieldName,
    VerificationStatus,
)

# Fields where multiple distinct values represent a disagreement rather than additive entries.
SINGLE_VALUE_FIELDS: set[FactFieldName] = {
    FactFieldName.WORKING_DAYS,
    FactFieldName.DAILY_WAGE,
    FactFieldName.OVERTIME_PAYMENT,
    FactFieldName.CONFIRMED_ADVANCE,
}

FIELD_LABELS: dict[FactFieldName, str] = {
    FactFieldName.WORKING_DAYS: "Working days",
    FactFieldName.DAILY_WAGE: "Agreed daily wage",
    FactFieldName.OVERTIME_PAYMENT: "Agreed overtime payment",
    FactFieldName.PAYMENT_RECEIVED: "Payment received",
    FactFieldName.CONFIRMED_ADVANCE: "Confirmed advance",
}


def _build_clarification_prompts(
    field_name: FactFieldName, values_summary: str
) -> tuple[str, str, str]:
    """Return (Hindi, Kannada, English) clarification prompts for a field conflict."""
    label = FIELD_LABELS.get(field_name, field_name.value)
    hi = (
        f"'{label}' ke liye alag-alag sabooton mein alag ginti mili hai ({values_summary}). "
        "Kripya sahi sankhya ki pushti karein taaki hisaab final kiya ja sake."
    )
    kn = (
        f"'{label}' ಕುರಿತು ವಿಭಿನ್ನ ದಾಖಲೆಗಳಲ್ಲಿ ಬೇರೆ ಬೇರೆ ಮಾಹಿತಿ ಇದೆ ({values_summary}). "
        "ಲೆಕ್ಕವನ್ನು ಅಂತಿಮಗೊಳಿಸಲು ದಯವಿಟ್ಟು ಸರಿಯಾದ ಸಂಖ್ಯೆಯನ್ನು ದೃಢೀಕರಿಸಿ."
    )
    en = (
        f"Conflicting values found for '{label}' across submitted evidence ({values_summary}). "
        "Please confirm the accurate value before finalizing the wage calculation."
    )
    return hi, kn, en


def detect_contradictions(
    facts: Iterable[ExtractedFact],
    existing_contradictions: list[ContradictionItem] | None = None,
) -> tuple[list[ExtractedFact], list[ContradictionItem]]:
    """
    Analyze extracted facts to detect cross-source contradictions.

    Preserves already-resolved contradictions when the underlying facts haven't changed,
    and updates verification_status on facts accordingly.
    """
    fact_list = [f.model_copy(deep=True) for f in facts]
    existing_by_field: dict[FactFieldName, ContradictionItem] = {
        c.field_name: c for c in (existing_contradictions or [])
    }

    by_field: dict[FactFieldName, list[ExtractedFact]] = defaultdict(list)
    for fact in fact_list:
        by_field[fact.field_name].append(fact)

    contradictions: list[ContradictionItem] = []

    for field_name, group in by_field.items():
        if field_name not in SINGLE_VALUE_FIELDS:
            # Additive fields (e.g., multiple UPI screenshots) are verified if not rejected.
            for f in group:
                if f.verification_status != VerificationStatus.REJECTED:
                    f.verification_status = VerificationStatus.VERIFIED
            continue

        active_facts = [
            f for f in group if f.verification_status != VerificationStatus.REJECTED
        ]
        distinct_values = sorted({f.value for f in active_facts})

        if len(distinct_values) <= 1:
            for f in active_facts:
                f.verification_status = VerificationStatus.VERIFIED
            continue

        # Check if there is an already-resolved contradiction for this field with same facts
        prev = existing_by_field.get(field_name)
        if prev and prev.resolved and prev.resolved_value is not None:
            for f in active_facts:
                if f.value == prev.resolved_value:
                    f.verification_status = VerificationStatus.VERIFIED
                else:
                    f.verification_status = VerificationStatus.REJECTED
            contradictions.append(prev)
            continue

        # Unresolved contradiction detected
        for f in active_facts:
            f.verification_status = VerificationStatus.CONTRADICTED

        summary_parts = [
            f"{f.source_title}: {f.value:g} {f.unit}" for f in active_facts
        ]
        values_summary = "; ".join(summary_parts)
        hi, kn, en = _build_clarification_prompts(field_name, values_summary)

        contradictions.append(
            ContradictionItem(
                id=f"contra-{field_name.value}",
                field_name=field_name,
                field_label=FIELD_LABELS.get(field_name, field_name.value),
                description=f"Sources disagree on {FIELD_LABELS.get(field_name, field_name.value)}: {values_summary}",
                conflicting_facts=active_facts,
                severity="high",
                resolved=False,
                clarification_prompt_hi=hi,
                clarification_prompt_kn=kn,
                clarification_prompt_en=en,
            )
        )

    return fact_list, contradictions


def resolve_contradiction(
    facts: list[ExtractedFact],
    contradictions: list[ContradictionItem],
    contradiction_id: str,
    confirmed_value: Decimal,
    resolution_note: str = "Confirmed by worker",
) -> tuple[list[ExtractedFact], list[ContradictionItem]]:
    """Mark a contradiction as resolved with the confirmed value and update fact statuses."""
    updated_facts = [f.model_copy(deep=True) for f in facts]
    updated_contradictions = [c.model_copy(deep=True) for c in contradictions]

    target_field: FactFieldName | None = None
    for c in updated_contradictions:
        if c.id == contradiction_id:
            c.resolved = True
            c.resolved_value = confirmed_value
            c.resolution_note = resolution_note
            target_field = c.field_name
            break

    if target_field is None:
        raise ValueError(f"Contradiction '{contradiction_id}' not found.")

    matched_any = False
    for f in updated_facts:
        if f.field_name == target_field:
            if f.value == confirmed_value:
                f.verification_status = VerificationStatus.VERIFIED
                matched_any = True
            else:
                f.verification_status = VerificationStatus.REJECTED

    # If the worker confirmed a value not present in any original source, add a verified worker-confirmed fact
    if not matched_any:
        from app.models.schemas import EvidenceSourceType, LanguageCode

        updated_facts.append(
            ExtractedFact(
                id=f"fact-confirmed-{target_field.value}",
                field_name=target_field,
                label=FIELD_LABELS.get(target_field, target_field.value),
                value=confirmed_value,
                unit="days" if target_field == FactFieldName.WORKING_DAYS else "INR",
                source_id="worker-clarification",
                source_title="Worker Voice Clarification",
                source_type=EvidenceSourceType.WORKER_VOICE,
                source_language=LanguageCode.HINDI,
                original_excerpt=resolution_note,
                translated_excerpt=resolution_note,
                audio_timestamp_or_region="Clarification step",
                confidence=1.0,
                verification_status=VerificationStatus.VERIFIED,
            )
        )

    return updated_facts, updated_contradictions
