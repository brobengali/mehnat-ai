from __future__ import annotations

import re
import uuid
from decimal import Decimal
from typing import Literal, Optional

from fastapi import FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.engine.calculator import (
    _format_inr,
    calculate_wage_ledger,
    generate_multilingual_explanations,
)
from app.engine.contradiction import detect_contradictions, resolve_contradiction
from app.models.schemas import (
    AuditCase,
    CaseSummary,
    CreateCaseRequest,
    DocumentJobStatusResponse,
    EvidenceItem,
    EvidenceSourceType,
    ExplanationRequest,
    ExplanationResponse,
    ExtractedFact,
    FactFieldName,
    LanguageCode,
    PrismTriageResponse,
    ReminderResponse,
    ResolveContradictionRequest,
    SubmitEvidenceRequest,
    VerificationStatus,
)
from app.services.demo_data import build_demo_case
from app.services.localization.capabilities import LANGUAGE_CAPABILITIES
from app.services.sarvam.telemetry import telemetry
from app.services.sarvam_client import SarvamProviderError, sarvam_service
from app.services.storage import case_store, document_job_store, max_days_for_period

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

# Isolated per-visitor demo sessions (never mixed with personal customer cases)
_DEMO_SESSIONS: dict[str, AuditCase] = {}
_BASE_DEMO_ID = "case-bengaluru-nov-2026"

ALLOWED_DOCUMENT_MIMES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "application/pdf",
}
ALLOWED_AUDIO_MIMES = {
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/webm",
    "video/webm",
    "application/octet-stream",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def _demo_key(session_id: Optional[str]) -> str:
    return session_id.strip() if session_id and session_id.strip() else "default"


def _get_or_init_demo_case(session_id: Optional[str] = None) -> AuditCase:
    key = _demo_key(session_id)
    if key not in _DEMO_SESSIONS:
        mode = "live" if sarvam_service.is_live else "demo"
        case = build_demo_case(sarvam_mode=mode)
        if key != "default":
            case.case_id = f"{_BASE_DEMO_ID}-{key[:12]}"
        _DEMO_SESSIONS[key] = case
    return _DEMO_SESSIONS[key]


def _save_case(case: AuditCase, session_id: Optional[str] = None) -> AuditCase:
    if case.is_demo or case.case_id.startswith(_BASE_DEMO_ID):
        key = _demo_key(session_id)
        if case.case_id != _BASE_DEMO_ID and key == "default":
            suffix = case.case_id.replace(f"{_BASE_DEMO_ID}-", "", 1)
            key = suffix or "default"
        _DEMO_SESSIONS[key] = case
        return case
    return case_store.save(case)


def _recompute_case(case: AuditCase, session_id: Optional[str] = None) -> AuditCase:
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
    return _save_case(case, session_id=session_id)


def _extract_tx_ref(text: str) -> Optional[str]:
    m = re.search(r"(?:ref|utr|txn|txnid|id)[:\s#-]*([A-Za-z0-9]{4,24})", text, re.IGNORECASE)
    return m.group(1).upper() if m else None


def _check_duplicate_payment(
    case: AuditCase, new_facts: list[ExtractedFact], raw_text: str
) -> None:
    tx_ref = _extract_tx_ref(raw_text)
    if tx_ref:
        for ev in case.evidence_items:
            if ev.transaction_ref and ev.transaction_ref.upper() == tx_ref:
                raise HTTPException(
                    status_code=409,
                    detail=f"Duplicate payment reference '{tx_ref}' already exists in this case.",
                )
    for nf in new_facts:
        if nf.field_name == FactFieldName.PAYMENT_RECEIVED:
            for existing in case.facts:
                if (
                    existing.field_name == FactFieldName.PAYMENT_RECEIVED
                    and existing.verification_status != VerificationStatus.REJECTED
                    and existing.value == nf.value
                    and existing.original_excerpt.strip().lower() == nf.original_excerpt.strip().lower()
                ):
                    raise HTTPException(
                        status_code=409,
                        detail=f"Duplicate payment of {_format_inr(nf.value)} with matching details was already recorded.",
                    )


@app.get("/health")
async def health_check() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "sarvam_live": sarvam_service.is_live,
        "mode": "live" if sarvam_service.is_live else "demo",
    }


@app.get("/api/cases", response_model=list[CaseSummary])
async def list_personal_cases() -> list[CaseSummary]:
    cases = case_store.list_personal()
    return [
        CaseSummary(
            case_id=c.case_id,
            worker_name=c.worker_name,
            work_type=c.work_type,
            work_location=c.work_location,
            period_label=c.period_label,
            outstanding_amount_inr=c.ledger.outstanding_amount_inr,
            status=c.ledger.status,
            evidence_count=len(c.evidence_items),
            created_at=c.created_at,
        )
        for c in cases
    ]


@app.post("/api/cases", response_model=AuditCase, status_code=201)
async def create_personal_case(payload: CreateCaseRequest) -> AuditCase:
    case_id = f"case-{uuid.uuid4().hex[:10]}"
    ev_items: list[EvidenceItem] = []
    facts: list[ExtractedFact] = []

    def add_initial_fact(
        field_name: FactFieldName,
        label: str,
        value: Optional[Decimal],
        unit: str,
        source_type: EvidenceSourceType,
        title: str,
    ) -> None:
        if value is None or field_name.value in payload.unknown_fields:
            return
        ev_id = f"ev-{uuid.uuid4().hex[:8]}"
        ev_items.append(
            EvidenceItem(
                id=ev_id,
                source_type=source_type,
                title=title,
                submitted_by=payload.worker_name,
                language=payload.worker_language,
                timestamp_label="Onboarding entry",
                raw_transcript_or_ocr=f"{label}: {value:g} {unit}",
                english_translation=f"{label}: {value:g} {unit}",
            )
        )
        facts.append(
            ExtractedFact(
                id=f"fact-{uuid.uuid4().hex[:8]}",
                field_name=field_name,
                label=label,
                value=value,
                unit=unit,
                source_id=ev_id,
                source_title=title,
                source_type=source_type,
                source_language=payload.worker_language,
                original_excerpt=f"{label}: {value:g} {unit}",
                translated_excerpt=f"{label}: {value:g} {unit}",
                audio_timestamp_or_region="Worker onboarding",
                confidence=1.0,
                verification_status=VerificationStatus.VERIFIED,
            )
        )

    if payload.working_days is not None and "working_days" not in payload.unknown_fields:
        max_days = max_days_for_period(payload.period_label)
        if payload.working_days > max_days:
            raise HTTPException(
                status_code=400,
                detail=f"{payload.period_label} cannot exceed {max_days} working days without shift details.",
            )

    add_initial_fact(
        FactFieldName.DAILY_WAGE,
        "Agreed daily wage",
        payload.daily_wage,
        "INR",
        EvidenceSourceType.SALARY_AGREEMENT,
        "Worker-entered daily wage",
    )
    add_initial_fact(
        FactFieldName.WORKING_DAYS,
        "Working days",
        payload.working_days,
        "days",
        EvidenceSourceType.WORKER_VOICE,
        "Worker-entered working days",
    )
    add_initial_fact(
        FactFieldName.OVERTIME_PAYMENT,
        "Agreed overtime payment",
        payload.overtime_payment,
        "INR",
        EvidenceSourceType.SALARY_AGREEMENT,
        "Worker-entered overtime",
    )
    add_initial_fact(
        FactFieldName.PAYMENT_RECEIVED,
        "Payment received",
        payload.payment_received,
        "INR",
        EvidenceSourceType.PAYMENT_SCREENSHOT,
        "Worker-entered payments received",
    )
    add_initial_fact(
        FactFieldName.CONFIRMED_ADVANCE,
        "Confirmed advance",
        payload.confirmed_advance,
        "INR",
        EvidenceSourceType.PAYMENT_SCREENSHOT,
        "Worker-entered advance",
    )

    case = AuditCase(
        case_id=case_id,
        worker_name=payload.worker_name.strip(),
        work_type=payload.work_type.strip() or "Construction",
        worker_origin=payload.worker_origin.strip(),
        work_location=payload.work_location.strip(),
        worker_language=payload.worker_language,
        contractor_name=payload.contractor_name.strip() or "Contractor",
        contractor_language=payload.contractor_language,
        period_label=payload.period_label.strip(),
        evidence_items=ev_items,
        facts=facts,
        contradictions=[],
        ledger=calculate_wage_ledger(facts, []),
        sarvam_mode="live" if sarvam_service.is_live else "demo",
        is_demo=False,
        unknown_fields=payload.unknown_fields,
    )
    return _recompute_case(case)


@app.get("/api/cases/demo", response_model=AuditCase)
async def get_demo_case(
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    return _get_or_init_demo_case(session_id or x_demo_session)


@app.post("/api/cases/demo/reset", response_model=AuditCase)
async def reset_demo_case(
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    key = _demo_key(session_id or x_demo_session)
    mode = "live" if sarvam_service.is_live else "demo"
    case = build_demo_case(sarvam_mode=mode)
    if key != "default":
        case.case_id = f"{_BASE_DEMO_ID}-{key[:12]}"
    _DEMO_SESSIONS[key] = case
    return case


def _resolve_case(case_id: str, session_id: Optional[str] = None) -> AuditCase:
    if case_id == _BASE_DEMO_ID:
        return _get_or_init_demo_case(session_id)
    if case_id.startswith(f"{_BASE_DEMO_ID}-"):
        suffix = case_id.replace(f"{_BASE_DEMO_ID}-", "", 1)
        return _get_or_init_demo_case(suffix)
    case = case_store.get(case_id)
    if not case:
        raise HTTPException(status_code=404, detail=f"Audit case '{case_id}' not found.")
    return case


@app.get("/api/cases/{case_id}", response_model=AuditCase)
async def get_case(
    case_id: str,
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    return _resolve_case(case_id, session_id or x_demo_session)


@app.delete("/api/cases/{case_id}")
async def delete_personal_case(case_id: str) -> dict[str, bool | str]:
    if case_id.startswith(_BASE_DEMO_ID):
        raise HTTPException(
            status_code=400, detail="Sample demonstration cases cannot be permanently deleted."
        )
    deleted = case_store.delete(case_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Audit case '{case_id}' not found.")
    return {"deleted": True, "case_id": case_id}


@app.post("/api/cases/{case_id}/resolve-contradiction", response_model=AuditCase)
async def resolve_case_contradiction(
    case_id: str,
    payload: ResolveContradictionRequest,
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    eff_session = session_id or x_demo_session
    case = _resolve_case(case_id, eff_session)

    target = next((c for c in case.contradictions if c.id == payload.contradiction_id), None)
    if target is None:
        raise HTTPException(
            status_code=404, detail=f"Contradiction '{payload.contradiction_id}' not found."
        )

    if payload.confirmed_value < 0:
        raise HTTPException(status_code=400, detail="Confirmed value cannot be negative.")

    if target.field_name == FactFieldName.WORKING_DAYS:
        max_days = max_days_for_period(case.period_label)
        note_l = payload.resolution_note.lower()
        has_shift_note = any(k in note_l for k in ("shift", "double", "overtime"))
        if payload.confirmed_value > max_days and not has_shift_note:
            raise HTTPException(
                status_code=400,
                detail=f"{case.period_label} has at most {max_days} calendar days. Mention shift work in the note if applicable.",
            )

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
    return _recompute_case(case, session_id=eff_session)


@app.post("/api/cases/{case_id}/evidence", response_model=AuditCase)
async def submit_evidence(
    case_id: str,
    payload: SubmitEvidenceRequest,
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    eff_session = session_id or x_demo_session
    case = _resolve_case(case_id, eff_session)
    english_text = await sarvam_service.translate_to_english(
        payload.raw_text, payload.language
    )
    tx_ref = _extract_tx_ref(payload.raw_text)
    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=payload.source_type,
        title=payload.title,
        submitted_by=payload.submitted_by,
        language=payload.language,
        timestamp_label=payload.timestamp_label,
        raw_transcript_or_ocr=payload.raw_text,
        english_translation=english_text,
        transaction_ref=tx_ref,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(
        evidence, payload.audio_timestamp_or_region
    )
    _check_duplicate_payment(case, extracted, payload.raw_text)
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    return _recompute_case(case, session_id=eff_session)


async def _apply_document_job_result(job: dict) -> dict:
    """Idempotently fetch Document AI results and apply them once to the target case."""
    if job.get("applied_to_case"):
        return job

    case = _resolve_case(job["case_id"], job.get("session_id"))
    lang = LanguageCode(job["language"])
    norm, raw_ocr, english_ocr, req_review = await sarvam_service.get_document_job_results(
        job["sarvam_job_id"], lang, case_id=case.case_id
    )
    manual_note = job.get("manual_note") or ""
    combined_raw = f"{raw_ocr}\n{manual_note}".strip() if manual_note.strip() else raw_ocr
    combined_en = f"{english_ocr}\n{manual_note}".strip() if manual_note.strip() else english_ocr
    tx_ref = _extract_tx_ref(combined_raw)

    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=EvidenceSourceType(job["source_type"]),
        title=job["title"],
        submitted_by=job["submitted_by"],
        language=lang,
        timestamp_label="Uploaded Document",
        raw_transcript_or_ocr=combined_raw,
        english_translation=combined_en,
        media_duration_or_size=f"{job.get('size_kb', 1)} KB",
        file_name=job["filename"],
        file_mime=job["mime_type"],
        transaction_ref=tx_ref,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(evidence, job["filename"])
    _check_duplicate_payment(case, extracted, combined_raw)
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    _recompute_case(case, session_id=job.get("session_id"))

    job["normalized_document"] = norm
    job["applied_to_case"] = True
    job["requires_review"] = req_review
    job["stage"] = "ready_for_review"
    return document_job_store.save(job["job_id"], job)


@app.get("/api/document-jobs/{job_id}", response_model=DocumentJobStatusResponse)
async def get_document_job(
    job_id: str,
    case_id: Optional[str] = Query(default=None),
) -> DocumentJobStatusResponse:
    job = document_job_store.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Document job '{job_id}' not found.")
    if case_id and job["case_id"] != case_id:
        raise HTTPException(status_code=403, detail="Not authorized to access this document job.")

    status = job["status"]
    if status in ("pending", "processing") and job.get("sarvam_job_id"):
        status, _retry = await sarvam_service.get_document_job_status(job["sarvam_job_id"])
        job["status"] = status
        if status == "processing":
            job["stage"] = "reading_document"
        elif status in ("completed", "partially_completed"):
            job["stage"] = "identifying_wages"
            try:
                job = await _apply_document_job_result(job)
            except HTTPException as exc:
                job["status"] = "failed"
                job["stage"] = "failed"
                job["error_detail"] = exc.detail
                document_job_store.save(job_id, job)
        elif status in ("failed", "rejected"):
            job["stage"] = "failed"
            job["error_detail"] = f"Document AI job {status}."
        document_job_store.save(job_id, job)

    updated_case = (
        _resolve_case(job["case_id"], job.get("session_id"))
        if job.get("applied_to_case")
        else None
    )
    return DocumentJobStatusResponse(
        job_id=job["job_id"],
        sarvam_job_id=job.get("sarvam_job_id"),
        case_id=job["case_id"],
        filename=job["filename"],
        status=job["status"],
        stage=job["stage"],
        provider=job.get("provider", "sarvam-document-ai"),
        requires_review=job.get("requires_review", True),
        error_detail=job.get("error_detail"),
        normalized_document=job.get("normalized_document"),
        updated_case=updated_case,
    )


@app.get("/api/document-jobs/{job_id}/result", response_model=DocumentJobStatusResponse)
async def get_document_job_result(
    job_id: str,
    case_id: Optional[str] = Query(default=None),
) -> DocumentJobStatusResponse:
    return await get_document_job(job_id=job_id, case_id=case_id)


@app.post("/api/cases/{case_id}/evidence/audio", response_model=AuditCase)
async def submit_audio_evidence(
    case_id: str,
    file: UploadFile = File(...),
    source_type: EvidenceSourceType = Form(EvidenceSourceType.WORKER_VOICE),
    title: str = Form("Uploaded Voice Note"),
    submitted_by: str = Form("Worker"),
    language: LanguageCode = Form(LanguageCode.HINDI),
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    eff_session = session_id or x_demo_session
    case = _resolve_case(case_id, eff_session)
    mime = (file.content_type or "application/octet-stream").lower().split(";")[0].strip()
    if mime not in ALLOWED_AUDIO_MIMES and not mime.startswith("audio/"):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format '{mime}'. Please upload WAV, MP3, M4A, or WEBM.",
        )

    audio_bytes = await file.read()
    if len(audio_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Audio file exceeds 10 MB limit.")

    try:
        transcript, english_text, _detected = await sarvam_service.transcribe_audio(
            audio_bytes,
            file.filename or "voice.wav",
            language,
            case_id=case.case_id,
            is_demo=case.is_demo,
        )
    except SarvamProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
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
        file_name=file.filename,
        file_mime=mime,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(
        evidence, "Uploaded Audio 00:00+"
    )
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    return _recompute_case(case, session_id=eff_session)


async def _apply_document_job_result(job: dict) -> dict:
    """Idempotently fetch Document AI results and apply them once to the target case."""
    if job.get("applied_to_case"):
        return job

    case = _resolve_case(job["case_id"], job.get("session_id"))
    lang = LanguageCode(job["language"])
    norm, raw_ocr, english_ocr, req_review = await sarvam_service.get_document_job_results(
        job["sarvam_job_id"], lang, case_id=case.case_id
    )
    manual_note = job.get("manual_note") or ""
    combined_raw = f"{raw_ocr}\n{manual_note}".strip() if manual_note.strip() else raw_ocr
    combined_en = f"{english_ocr}\n{manual_note}".strip() if manual_note.strip() else english_ocr
    tx_ref = _extract_tx_ref(combined_raw)

    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=EvidenceSourceType(job["source_type"]),
        title=job["title"],
        submitted_by=job["submitted_by"],
        language=lang,
        timestamp_label="Uploaded Document",
        raw_transcript_or_ocr=combined_raw,
        english_translation=combined_en,
        media_duration_or_size=f"{job.get('size_kb', 1)} KB",
        file_name=job["filename"],
        file_mime=job["mime_type"],
        transaction_ref=tx_ref,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(evidence, job["filename"])
    _check_duplicate_payment(case, extracted, combined_raw)
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    _recompute_case(case, session_id=job.get("session_id"))

    job["normalized_document"] = norm
    job["applied_to_case"] = True
    job["requires_review"] = req_review
    job["stage"] = "ready_for_review"
    return document_job_store.save(job["job_id"], job)


@app.get("/api/document-jobs/{job_id}", response_model=DocumentJobStatusResponse)
async def get_document_job(
    job_id: str,
    case_id: Optional[str] = Query(default=None),
) -> DocumentJobStatusResponse:
    job = document_job_store.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Document job '{job_id}' not found.")
    if case_id and job["case_id"] != case_id:
        raise HTTPException(status_code=403, detail="Not authorized to access this document job.")

    status = job["status"]
    if status in ("pending", "processing") and job.get("sarvam_job_id"):
        status, _retry = await sarvam_service.get_document_job_status(job["sarvam_job_id"])
        job["status"] = status
        if status == "processing":
            job["stage"] = "reading_document"
        elif status in ("completed", "partially_completed"):
            job["stage"] = "identifying_wages"
            try:
                job = await _apply_document_job_result(job)
            except HTTPException as exc:
                job["status"] = "failed"
                job["stage"] = "failed"
                job["error_detail"] = exc.detail
                document_job_store.save(job_id, job)
        elif status in ("failed", "rejected"):
            job["stage"] = "failed"
            job["error_detail"] = f"Document AI job {status}."
        document_job_store.save(job_id, job)

    updated_case = (
        _resolve_case(job["case_id"], job.get("session_id"))
        if job.get("applied_to_case")
        else None
    )
    return DocumentJobStatusResponse(
        job_id=job["job_id"],
        sarvam_job_id=job.get("sarvam_job_id"),
        case_id=job["case_id"],
        filename=job["filename"],
        status=job["status"],
        stage=job["stage"],
        provider=job.get("provider", "sarvam-document-ai"),
        requires_review=job.get("requires_review", True),
        error_detail=job.get("error_detail"),
        normalized_document=job.get("normalized_document"),
        updated_case=updated_case,
    )


@app.get("/api/document-jobs/{job_id}/result", response_model=DocumentJobStatusResponse)
async def get_document_job_result(
    job_id: str,
    case_id: Optional[str] = Query(default=None),
) -> DocumentJobStatusResponse:
    return await get_document_job(job_id=job_id, case_id=case_id)


@app.post("/api/cases/{case_id}/evidence/document")
async def submit_document_evidence(
    case_id: str,
    file: UploadFile = File(...),
    source_type: EvidenceSourceType = Form(EvidenceSourceType.ATTENDANCE_REGISTER),
    title: str = Form("Uploaded Document"),
    submitted_by: str = Form("Worker"),
    language: LanguageCode = Form(LanguageCode.ENGLISH),
    manual_note: str = Form(""),
    async_mode: bool = Query(default=False),
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
):
    eff_session = session_id or x_demo_session
    case = _resolve_case(case_id, eff_session)

    mime = (file.content_type or "").lower().split(";")[0].strip()
    fname = (file.filename or "document").lower()
    valid_ext = fname.endswith((".jpg", ".jpeg", ".png", ".webp", ".pdf"))
    if mime not in ALLOWED_DOCUMENT_MIMES and not valid_ext:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported document type '{mime or fname}'. Allowed: JPG, JPEG, PNG, WEBP, PDF.",
        )

    doc_bytes = await file.read()
    if len(doc_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(doc_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Document exceeds 10 MB size limit.")

    if async_mode and sarvam_service.is_live:
        sarvam_job_id, init_status = await sarvam_service.submit_document_job(
            doc_bytes,
            file.filename or "document",
            mime or "application/octet-stream",
            language,
            case_id=case.case_id,
        )
        app_job_id = f"docjob-{uuid.uuid4().hex[:10]}"
        job_record = {
            "job_id": app_job_id,
            "sarvam_job_id": sarvam_job_id,
            "case_id": case.case_id,
            "session_id": eff_session,
            "filename": file.filename or "document",
            "mime_type": mime or "application/octet-stream",
            "size_kb": max(1, len(doc_bytes) // 1024),
            "source_type": source_type.value,
            "title": title,
            "submitted_by": submitted_by,
            "language": language.value,
            "manual_note": manual_note,
            "status": init_status,
            "stage": "reading_document",
            "provider": "sarvam-document-ai",
            "requires_review": True,
            "applied_to_case": False,
            "normalized_document": None,
            "error_detail": None,
        }
        document_job_store.save(app_job_id, job_record)
        return JSONResponse(
            status_code=202,
            content=DocumentJobStatusResponse(
                job_id=app_job_id,
                sarvam_job_id=sarvam_job_id,
                case_id=case.case_id,
                filename=job_record["filename"],
                status=init_status if init_status in ("pending", "processing") else "pending",
                stage="reading_document",
                provider="sarvam-document-ai",
                requires_review=True,
            ).model_dump(mode="json"),
        )

    try:
        raw_ocr, english_ocr, _needs_manual = await sarvam_service.parse_document(
            doc_bytes,
            file.filename or "document",
            mime or "application/octet-stream",
            language,
            case_id=case.case_id,
            is_demo=case.is_demo,
        )
    except SarvamProviderError as exc:
        if not manual_note.strip():
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        raw_ocr = f"Uploaded file '{file.filename}' (manual note provided)"
        english_ocr = raw_ocr
    combined_raw = f"{raw_ocr}\n{manual_note}".strip() if manual_note.strip() else raw_ocr
    combined_en = f"{english_ocr}\n{manual_note}".strip() if manual_note.strip() else english_ocr
    tx_ref = _extract_tx_ref(combined_raw)

    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=source_type,
        title=title,
        submitted_by=submitted_by,
        language=language,
        timestamp_label="Uploaded Document",
        raw_transcript_or_ocr=combined_raw,
        english_translation=combined_en,
        media_duration_or_size=f"{max(1, len(doc_bytes) // 1024)} KB",
        file_name=file.filename,
        file_mime=mime,
        transaction_ref=tx_ref,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(
        evidence, file.filename or "Uploaded Document"
    )
    _check_duplicate_payment(case, extracted, combined_raw)
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    return _recompute_case(case, session_id=eff_session)


async def _apply_document_job_result(job: dict) -> dict:
    """Idempotently fetch Document AI results and apply them once to the target case."""
    if job.get("applied_to_case"):
        return job

    case = _resolve_case(job["case_id"], job.get("session_id"))
    lang = LanguageCode(job["language"])
    norm, raw_ocr, english_ocr, req_review = await sarvam_service.get_document_job_results(
        job["sarvam_job_id"], lang, case_id=case.case_id
    )
    manual_note = job.get("manual_note") or ""
    combined_raw = f"{raw_ocr}\n{manual_note}".strip() if manual_note.strip() else raw_ocr
    combined_en = f"{english_ocr}\n{manual_note}".strip() if manual_note.strip() else english_ocr
    tx_ref = _extract_tx_ref(combined_raw)

    evidence = EvidenceItem(
        id=f"ev-{uuid.uuid4().hex[:8]}",
        source_type=EvidenceSourceType(job["source_type"]),
        title=job["title"],
        submitted_by=job["submitted_by"],
        language=lang,
        timestamp_label="Uploaded Document",
        raw_transcript_or_ocr=combined_raw,
        english_translation=combined_en,
        media_duration_or_size=f"{job.get('size_kb', 1)} KB",
        file_name=job["filename"],
        file_mime=job["mime_type"],
        transaction_ref=tx_ref,
    )
    extracted = await sarvam_service.extract_facts_from_evidence(evidence, job["filename"])
    _check_duplicate_payment(case, extracted, combined_raw)
    case.evidence_items.append(evidence)
    case.facts.extend(extracted)
    _recompute_case(case, session_id=job.get("session_id"))

    job["normalized_document"] = norm
    job["applied_to_case"] = True
    job["requires_review"] = req_review
    job["stage"] = "ready_for_review"
    return document_job_store.save(job["job_id"], job)


@app.get("/api/document-jobs/{job_id}", response_model=DocumentJobStatusResponse)
async def get_document_job(
    job_id: str,
    case_id: Optional[str] = Query(default=None),
) -> DocumentJobStatusResponse:
    job = document_job_store.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Document job '{job_id}' not found.")
    if case_id and job["case_id"] != case_id:
        raise HTTPException(status_code=403, detail="Not authorized to access this document job.")

    status = job["status"]
    if status in ("pending", "processing") and job.get("sarvam_job_id"):
        status, _retry = await sarvam_service.get_document_job_status(job["sarvam_job_id"])
        job["status"] = status
        if status == "processing":
            job["stage"] = "reading_document"
        elif status in ("completed", "partially_completed"):
            job["stage"] = "identifying_wages"
            try:
                job = await _apply_document_job_result(job)
            except HTTPException as exc:
                job["status"] = "failed"
                job["stage"] = "failed"
                job["error_detail"] = exc.detail
                document_job_store.save(job_id, job)
        elif status in ("failed", "rejected"):
            job["stage"] = "failed"
            job["error_detail"] = f"Document AI job {status}."
        document_job_store.save(job_id, job)

    updated_case = (
        _resolve_case(job["case_id"], job.get("session_id"))
        if job.get("applied_to_case")
        else None
    )
    return DocumentJobStatusResponse(
        job_id=job["job_id"],
        sarvam_job_id=job.get("sarvam_job_id"),
        case_id=job["case_id"],
        filename=job["filename"],
        status=job["status"],
        stage=job["stage"],
        provider=job.get("provider", "sarvam-document-ai"),
        requires_review=job.get("requires_review", True),
        error_detail=job.get("error_detail"),
        normalized_document=job.get("normalized_document"),
        updated_case=updated_case,
    )


@app.get("/api/document-jobs/{job_id}/result", response_model=DocumentJobStatusResponse)
async def get_document_job_result(
    job_id: str,
    case_id: Optional[str] = Query(default=None),
) -> DocumentJobStatusResponse:
    return await get_document_job(job_id=job_id, case_id=case_id)


@app.delete("/api/cases/{case_id}/evidence/{evidence_id}", response_model=AuditCase)
async def delete_evidence_item(
    case_id: str,
    evidence_id: str,
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> AuditCase:
    eff_session = session_id or x_demo_session
    case = _resolve_case(case_id, eff_session)
    before = len(case.evidence_items)
    case.evidence_items = [e for e in case.evidence_items if e.id != evidence_id]
    if len(case.evidence_items) == before:
        raise HTTPException(status_code=404, detail=f"Evidence '{evidence_id}' not found.")
    case.facts = [f for f in case.facts if f.source_id != evidence_id]
    return _recompute_case(case, session_id=eff_session)


@app.post("/api/cases/{case_id}/explain", response_model=ExplanationResponse)
async def explain_case(
    case_id: str,
    payload: ExplanationRequest,
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> ExplanationResponse:
    case = _resolve_case(case_id, session_id or x_demo_session)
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
async def generate_payment_reminder(
    case_id: str,
    tone: Literal["friendly", "professional", "firm"] = Query(default="professional"),
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> ReminderResponse:
    case = _resolve_case(case_id, session_id or x_demo_session)
    outstanding = case.ledger.outstanding_amount_inr
    if outstanding is None:
        raise HTTPException(
            status_code=400,
            detail="Cannot draft a payment reminder until daily wage and working days are provided.",
        )
    formatted = _format_inr(outstanding)
    days = int(case.ledger.working_days)
    expected = _format_inr(case.ledger.total_expected_inr)
    received = _format_inr(case.ledger.payment_received_inr)
    advance = _format_inr(case.ledger.confirmed_advance_inr)

    if tone == "friendly":
        en_msg = (
            f"Namaste {case.contractor_name} ji, hope you are doing well. As per my {case.period_label} work notes "
            f"({days} days), {formatted} appears to be remaining after {received} paid and {advance} advance. "
            "Could you please check and let me know when the remaining amount can be sent? Thank you."
        )
        hi_msg = (
            f"Namaste {case.contractor_name} ji, ummeed hai aap theek honge. Mere {case.period_label} ke {days} din ke kaam "
            f"ke hisaab se {received} milne aur {advance} advance ke baad {formatted} baaki lag rahe hain. "
            "Kripya ek baar dekh kar bata dein ki baaki payment kab tak ho payega. Dhanyavaad."
        )
    elif tone == "firm":
        en_msg = (
            f"Namaste {case.contractor_name}, this is a follow-up regarding the verified {case.period_label} wage record "
            f"for {case.worker_name} ({days} days). Out of {expected} earned, {received} was paid and {advance} adjusted, "
            f"leaving {formatted} outstanding. Kindly review and clear the balance via UPI at your earliest."
        )
        hi_msg = (
            f"Namaste {case.contractor_name} ji, {case.period_label} ke {days} din ke kaam ({case.worker_name}) ke hisaab se "
            f"kul {expected} mein se {received} aur {advance} advance ke baad {formatted} baaki hain. "
            "Kripya hisaab check karke baaki rashi jald UPI se bhejne ki kripa karein."
        )
    else:
        en_msg = (
            f"Hello {case.contractor_name}, as per the verified {case.period_label} attendance & wage ledger for "
            f"{case.worker_name} ({days} days), out of {expected} total expected, "
            f"{received} has been received and {advance} advance adjusted. "
            f"Kindly clear the remaining balance of {formatted} via UPI. Thank you."
        )
        hi_msg = (
            f"Namaste {case.contractor_name} ji, {case.period_label} ke {days} din ke kaam ({case.worker_name}) ke hisaab se "
            f"kul {expected} mein se {received} mil chuke hain "
            f"aur {advance} advance kata hai. "
            f"Baaki {formatted} ka payment kripya UPI se bhej dein. Dhanyavaad."
        )

    kn_msg = (
        f"ನಮಸ್ಕಾರ {case.contractor_name} ಅವರೇ, {case.period_label} ತಿಂಗಳ {days} ದಿನಗಳ ಕೆಲಸದ ಲೆಕ್ಕದ ಪ್ರಕಾರ "
        f"({case.worker_name}), ಒಟ್ಟು {expected} ರಲ್ಲಿ "
        f"{received} ಪಾವತಿಯಾಗಿದೆ ಮತ್ತು {advance} ಮುಂಗಡ ಕಡಿತವಾಗಿದೆ. "
        f"ಬಾಕಿ ಇರುವ {formatted} ಹಣವನ್ನು ದಯವಿಟ್ಟು UPI ಮೂಲಕ ಪಾವತಿಸಿ. ಧನ್ಯವಾದಗಳು."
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
    case_id: str,
    contradiction_id: str | None = None,
    session_id: Optional[str] = Query(default=None),
    x_demo_session: Optional[str] = Header(default=None),
) -> PrismTriageResponse:
    case = _resolve_case(case_id, session_id or x_demo_session)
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
        target.field_label, target.conflicting_facts, case_id=case.case_id
    )


@app.get("/api/capabilities")
async def get_capabilities():
    return {
        "languages": {
            code: {
                "id": cap.id,
                "native_name": cap.native_name,
                "english_name": cap.english_name,
                "direction": cap.direction,
                "supports_stt": cap.supports_stt,
                "supports_dictate": cap.supports_dictate,
                "supports_bulbul": cap.supports_bulbul,
                "supports_mayura": cap.supports_mayura,
                "supports_sarvam_translate": cap.supports_sarvam_translate,
                "supports_document_ai": cap.supports_document_ai,
                "supports_voice_agent": cap.supports_voice_agent,
            }
            for code, cap in LANGUAGE_CAPABILITIES.items()
        },
        "telephony_configured": False,
        "telephony_note": "Telephone calling via Sarvam Voice Agents (Samvaad) requires SIP/telephony provisioning. Browser-based voice assistant is active.",
    }


@app.get("/api/cases/{case_id}/telemetry")
async def get_case_telemetry(case_id: str):
    return {
        "case_id": case_id,
        "sarvam_live": sarvam_service.is_live,
        "calls": telemetry.get_case_log(case_id),
    }


@app.post("/api/onboarding/voice-extract")
async def onboarding_voice_extract(
    file: UploadFile | None = File(default=None),
    text: str = Form(default=""),
    language: LanguageCode = Form(default=LanguageCode.HINDI),
):
    """
    Use Sarvam Dictate (if audio provided) + Sarvam 105B to extract structured
    onboarding fields and identify only missing fields.
    """
    transcript = text.strip()
    if file is not None:
        audio_bytes = await file.read()
        try:
            transcript = await sarvam_service.dictate_audio(
                audio_bytes, file.filename or "onboarding.wav", language, case_id="onboarding"
            )
        except SarvamProviderError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    if not transcript:
        raise HTTPException(status_code=400, detail="Please speak or enter text to extract details.")

    extracted = await sarvam_service.extract_onboarding_from_text(transcript, language)
    required_calc_fields = [
        k for k in ("working_days", "daily_wage") if extracted.get(k) is None
    ]
    unknown_financial_fields = [
        k
        for k in ("overtime_payment", "advance_received", "payment_received")
        if extracted.get(k) is None
    ]
    optional_identity_fields = [
        k for k in ("worker_name", "month") if extracted.get(k) is None
    ]
    clarification_prompts = []
    if "advance_received" in unknown_financial_fields:
        clarification_prompts.append(
            {
                "field": "advance_received",
                "question": "Did you receive any advance payment?",
                "options": ["yes_enter_amount", "no_none", "not_sure"],
            }
        )
    if "overtime_payment" in unknown_financial_fields:
        clarification_prompts.append(
            {
                "field": "overtime_payment",
                "question": "Did you work overtime or receive any additional payment?",
                "options": ["yes_enter_amount", "no_none", "not_sure"],
            }
        )

    return {
        "transcript": transcript,
        "extracted": extracted,
        "missing_fields": required_calc_fields + unknown_financial_fields,
        "required_calculation_fields": required_calc_fields,
        "unknown_financial_fields": unknown_financial_fields,
        "optional_identity_fields": optional_identity_fields,
        "clarification_prompts": clarification_prompts,
        "telephony_configured": False,
    }


@app.post("/api/assistant/turn")
async def voice_assistant_turn(
    message: str = Form(...),
    language: LanguageCode = Form(default=LanguageCode.HINDI),
    case_id: str | None = Form(default=None),
):
    """
    Browser-based Mehnat Voice Assistant. Extracts details or answers questions
    using deterministic case tools without ever sending contractor messages automatically.
    """
    extracted = await sarvam_service.extract_onboarding_from_text(message, language, case_id=case_id or "assistant")
    missing = [
        k for k in ("worker_name", "month", "daily_wage", "working_days")
        if extracted.get(k) is None
    ]
    reply_en = (
        f"I understood: days={extracted.get('working_days')}, daily_wage={extracted.get('daily_wage')}, "
        f"paid={extracted.get('payment_received')}. "
        + (f"Still needed: {', '.join(missing)}." if missing else "All key wage details are ready to calculate.")
    )
    reply_localized = (
        reply_en
        if language == LanguageCode.ENGLISH
        else await sarvam_service.translate_from_english(reply_en, language, case_id=case_id or "assistant")
    )
    return {
        "reply": reply_localized,
        "extracted": extracted,
        "missing_fields": missing,
        "telephony_configured": False,
    }
