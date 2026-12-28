from __future__ import annotations

import uuid
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.engine.calculator import (
    _format_inr,
    calculate_wage_ledger,
    generate_multilingual_explanations,
)
from app.engine.contradiction import detect_contradictions, resolve_contradiction
from app.models.schemas import (
    AuditCase,
    EvidenceItem,
    EvidenceSourceType,
    ExplanationRequest,
    ExplanationResponse,
    LanguageCode,
    PrismTriageResponse,
    ReminderResponse,
    ResolveContradictionRequest,
    SubmitEvidenceRequest,
)
from app.services.demo_data import build_demo_case
from app.services.sarvam_client import sarvam_service

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Multilingual AI wage auditor for India's informal workforce.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for MVP (can be backed by PostgreSQL / Supabase via DATABASE_URL)
_CASES: dict[str, AuditCase] = {}


def _get_or_init_demo_case() -> AuditCase:
    demo_id = "case-bengaluru-nov-2026"
    if demo_id not in _CASES:
        mode = "live" if sarvam_service.is_live else "demo"
        _CASES[demo_id] = build_demo_case(sarvam_mode=mode)
    return _CASES[demo_id]


def _recompute_case(case: AuditCase) -> AuditCase:
    facts, contradictions = detect_contradictions(case.facts, case.contradictions)
    ledger = calculate_wage_ledger(facts, contradictions)
    hi, kn, en = generate_multilingual_explanations(ledger)

    case.facts = facts
    case.contradictions = contradictions
    case.ledger = ledger
    case.explanation_text_hi = hi
    case.explanation_text_kn = kn
    case.explanation_text_en = en
    case.sarvam_mode = "live" if sarvam_service.is_live else "demo"
    return case


@app.get("/health")
async def health_check() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "sarvam_live": sarvam_service.is_live,
        "mode": "live" if sarvam_service.is_live else "demo",
    }


@app.get("/api/cases/demo", response_model=AuditCase)
async def get_demo_case() -> AuditCase:
    return _get_or_init_demo_case()


@app.post("/api/cases/demo/reset", response_model=AuditCase)
async def reset_demo_case() -> AuditCase:
    mode = "live" if sarvam_service.is_live else "demo"
    case = build_demo_case(sarvam_mode=mode)
    _CASES[case.case_id] = case
    return case


@app.get("/api/cases/{case_id}", response_model=AuditCase)
async def get_case(case_id: str) -> AuditCase:
    if case_id == "case-bengaluru-nov-2026":
        return _get_or_init_demo_case()
    case = _CASES.get(case_id)
    if not case:
        raise HTTPException(status_code=404, detail=f"Audit case '{case_id}' not found.")
    return case


@app.post("/api/cases/{case_id}/resolve-contradiction", response_model=AuditCase)
async def resolve_case_contradiction(
    case_id: str, payload: ResolveContradictionRequest
) -> AuditCase:
    case = await get_case(case_id)
    try:
        updated_facts, updated_contradictions = resolve_contradiction(
            case.facts,
            case.contradictions,
            payload.contradiction_id,
            payload.confirmed_value,
            payload.resolution_note,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    case.facts = updated_facts
    case.contradictions = updated_contradictions
    return _recompute_case(case)


@app.post("/api/cases/{case_id}/evidence", response_model=AuditCase)
async def submit_evidence(case_id: str, payload: SubmitEvidenceRequest) -> AuditCase:
    case = await get_case(case_id)
    english_text = await sarvam_service.translate_to_english(
        payload.raw_text, payload.language
    )
    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=payload.source_type,
        title=payload.title,
        submitted_by=payload.submitted_by,
        language=payload.language,
        timestamp_label=payload.timestamp_label,
        raw_transcript_or_ocr=payload.raw_text,
        english_translation=english_text,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(
        evidence, payload.audio_timestamp_or_region
    )
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    return _recompute_case(case)


@app.post("/api/cases/{case_id}/evidence/audio", response_model=AuditCase)
async def submit_audio_evidence(
    case_id: str,
    file: UploadFile = File(...),
    source_type: EvidenceSourceType = Form(EvidenceSourceType.WORKER_VOICE),
    title: str = Form("Uploaded Voice Note"),
    submitted_by: str = Form("Worker"),
    language: LanguageCode = Form(LanguageCode.HINDI),
) -> AuditCase:
    case = await get_case(case_id)
    audio_bytes = await file.read()
    transcript, english_text = await sarvam_service.transcribe_audio(
        audio_bytes, file.filename or "voice.wav", language
    )
    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=source_type,
        title=title,
        submitted_by=submitted_by,
        language=language,
        timestamp_label="Uploaded Audio",
        raw_transcript_or_ocr=transcript,
        english_translation=english_text,
        media_duration_or_size=f"{max(1, len(audio_bytes) // 1024)} KB",
    )
    extracted = await sarvam_service.extract_facts_from_evidence(
        evidence, "Uploaded Audio 00:00+"
    )
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    return _recompute_case(case)


@app.post("/api/cases/{case_id}/explain", response_model=ExplanationResponse)
async def explain_case(case_id: str, payload: ExplanationRequest) -> ExplanationResponse:
    case = await get_case(case_id)
    text_map = {
        LanguageCode.HINDI: case.explanation_text_hi,
        LanguageCode.KANNADA: case.explanation_text_kn,
        LanguageCode.ENGLISH: case.explanation_text_en,
    }
    text = text_map.get(payload.language)
    if text is None:
        text = await sarvam_service.translate_from_english(
            case.explanation_text_en, payload.language
        )
    audio_b64, provider = await sarvam_service.synthesize_speech(text, payload.language)
    return ExplanationResponse(
        language=payload.language,
        text=text,
        audio_base64=audio_b64,
        tts_provider=provider,  # type: ignore[arg-type]
    )


@app.get("/api/cases/{case_id}/reminder", response_model=ReminderResponse)
async def generate_payment_reminder(case_id: str) -> ReminderResponse:
    case = await get_case(case_id)
    outstanding = case.ledger.outstanding_amount_inr
    formatted = _format_inr(outstanding)
    days = int(case.ledger.working_days)

    kn_msg = (
        f"ನಮಸ್ಕಾರ {case.contractor_name} ಅವರೇ, {case.period_label} ತಿಂಗಳ {days} ದಿನಗಳ ಕೆಲಸದ ಲೆಕ್ಕದ ಪ್ರಕಾರ "
        f"({case.worker_name}), ಒಟ್ಟು {_format_inr(case.ledger.total_expected_inr)} ರಲ್ಲಿ "
        f"{_format_inr(case.ledger.payment_received_inr)} ಪಾವತಿಯಾಗಿದೆ ಮತ್ತು {_format_inr(case.ledger.confirmed_advance_inr)} ಮುಂಗಡ ಕಡಿತವಾಗಿದೆ. "
        f"ಬಾಕಿ ಇರುವ {formatted} ಹಣವನ್ನು ದಯವಿಟ್ಟು UPI ಮೂಲಕ ಪಾವತಿಸಿ. ಧನ್ಯವಾದಗಳು."
    )
    hi_msg = (
        f"Namaste {case.contractor_name} ji, {case.period_label} ke {days} din ke kaam ({case.worker_name}) ke hisaab se "
        f"kul {_format_inr(case.ledger.total_expected_inr)} mein se {_format_inr(case.ledger.payment_received_inr)} mil chuke hain "
        f"aur {_format_inr(case.ledger.confirmed_advance_inr)} advance kata hai. "
        f"Baaki {formatted} ka payment kripya UPI se bhej dein. Dhanyavaad."
    )
    en_msg = (
        f"Hello {case.contractor_name}, as per the verified {case.period_label} attendance & wage ledger for "
        f"{case.worker_name} ({days} days), out of {_format_inr(case.ledger.total_expected_inr)} total expected, "
        f"{_format_inr(case.ledger.payment_received_inr)} has been received and {_format_inr(case.ledger.confirmed_advance_inr)} advance adjusted. "
        f"Kindly clear the remaining balance of {formatted} via UPI. Thank you."
    )

    return ReminderResponse(
        contractor_name=case.contractor_name,
        contractor_language=case.contractor_language,
        outstanding_amount_inr=outstanding,
        message_contractor_lang=kn_msg,
        message_worker_lang=hi_msg,
        message_english=en_msg,
    )


@app.post("/api/cases/{case_id}/prism-triage", response_model=PrismTriageResponse)
async def prism_triage_contradiction(
    case_id: str, contradiction_id: str | None = None
) -> PrismTriageResponse:
    case = await get_case(case_id)
    target = next(
        (
            c
            for c in case.contradictions
            if (contradiction_id is None and not c.resolved)
            or c.id == contradiction_id
        ),
        None,
    )
    if target is None:
        raise HTTPException(
            status_code=404,
            detail="No matching contradiction found for Sarvam Prism triage.",
        )
    return await sarvam_service.evaluate_contradiction_with_prism(
        target.field_label, target.conflicting_facts
    )
