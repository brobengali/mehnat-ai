from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field


class LanguageCode(str, Enum):
    HINDI = "hi-IN"
    KANNADA = "kn-IN"
    ENGLISH = "en-IN"
    BENGALI = "bn-IN"
    TAMIL = "ta-IN"
    TELUGU = "te-IN"
    MARATHI = "mr-IN"
    GUJARATI = "gu-IN"
    MALAYALAM = "ml-IN"
    PUNJABI = "pa-IN"
    ODIA = "od-IN"
    ASSAMESE = "as-IN"
    URDU = "ur-IN"
    SANSKRIT = "sa-IN"
    KASHMIRI = "ks-IN"
    KONKANI = "kok-IN"
    MAITHILI = "mai-IN"
    MANIPURI = "mni-IN"
    NEPALI = "ne-IN"
    BODO = "brx-IN"
    DOGRI = "doi-IN"
    SANTALI = "sat-IN"
    SINDHI = "sd-IN"


class EvidenceSourceType(str, Enum):
    CONTRACTOR_VOICE = "contractor_voice"
    WORKER_VOICE = "worker_voice"
    ATTENDANCE_REGISTER = "attendance_register"
    PAYMENT_SCREENSHOT = "payment_screenshot"
    SALARY_AGREEMENT = "salary_agreement"


class VerificationStatus(str, Enum):
    VERIFIED = "verified"
    NEEDS_CLARIFICATION = "needs_clarification"
    CONTRADICTED = "contradicted"
    REJECTED = "rejected"


class FactFieldName(str, Enum):
    WORKING_DAYS = "working_days"
    DAILY_WAGE = "daily_wage"
    OVERTIME_PAYMENT = "overtime_payment"
    PAYMENT_RECEIVED = "payment_received"
    CONFIRMED_ADVANCE = "confirmed_advance"


class EvidenceItem(BaseModel):
    """Raw submitted artifact (audio, image, or document) in an audit case."""

    id: str
    source_type: EvidenceSourceType
    title: str
    submitted_by: str
    language: LanguageCode
    timestamp_label: str
    raw_transcript_or_ocr: str
    english_translation: str
    media_duration_or_size: str = ""
    file_name: Optional[str] = None
    file_mime: Optional[str] = None
    transaction_ref: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ExtractedFact(BaseModel):
    """A single structured fact extracted from an evidence item with full provenance."""

    id: str
    field_name: FactFieldName
    label: str
    value: Decimal
    unit: str = "INR"
    source_id: str
    source_title: str
    source_type: EvidenceSourceType
    source_language: LanguageCode
    original_excerpt: str
    translated_excerpt: str
    audio_timestamp_or_region: str
    confidence: float = Field(ge=0.0, le=1.0)
    verification_status: VerificationStatus = VerificationStatus.NEEDS_CLARIFICATION


class ContradictionItem(BaseModel):
    """A detected disagreement across multiple evidence sources for the same field."""

    id: str
    field_name: FactFieldName
    field_label: str
    description: str
    conflicting_facts: list[ExtractedFact]
    severity: Literal["high", "medium", "low"] = "high"
    resolved: bool = False
    resolved_value: Optional[Decimal] = None
    resolution_note: Optional[str] = None
    clarification_prompt_hi: str
    clarification_prompt_kn: str
    clarification_prompt_en: str


class LedgerLineItem(BaseModel):
    """A single row in the reconstructed wage ledger, linked to its supporting facts."""

    particular: str
    field_key: str
    amount_or_value: Decimal
    formatted_value: str
    is_currency: bool = True
    verification_status: VerificationStatus
    supporting_fact_ids: list[str] = Field(default_factory=list)
    formula_note: str = ""


class WageLedger(BaseModel):
    """Deterministic Python-computed financial summary."""

    working_days: Decimal
    daily_wage_inr: Decimal
    regular_earnings_inr: Decimal
    overtime_payment_inr: Decimal
    total_expected_inr: Decimal
    payment_received_inr: Decimal
    confirmed_advance_inr: Decimal
    outstanding_amount_inr: Optional[Decimal] = None
    status: Literal["finalized", "pending_clarification"]
    calculation_status: Literal[
        "estimated_outstanding",
        "confirmed_by_worker",
        "pending_evidence_review",
        "fully_paid",
        "potential_overpayment",
        "insufficient_information",
    ] = "estimated_outstanding"
    missing_required_fields: list[str] = Field(default_factory=list)
    unresolved_contradictions_count: int = 0
    line_items: list[LedgerLineItem] = Field(default_factory=list)


class AuditCase(BaseModel):
    """Complete employment wage audit case."""

    case_id: str
    worker_name: str
    worker_origin: str
    work_location: str
    worker_language: LanguageCode = LanguageCode.HINDI
    contractor_name: str
    contractor_language: LanguageCode = LanguageCode.KANNADA
    period_label: str
    evidence_items: list[EvidenceItem] = Field(default_factory=list)
    facts: list[ExtractedFact] = Field(default_factory=list)
    contradictions: list[ContradictionItem] = Field(default_factory=list)
    ledger: WageLedger
    explanation_text_hi: str = ""
    explanation_text_kn: str = ""
    explanation_text_en: str = ""
    sarvam_mode: Literal["live", "demo"] = "demo"
    is_demo: bool = False
    work_type: str = "Construction"
    unknown_fields: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class CreateCaseRequest(BaseModel):
    worker_name: str = Field(min_length=1, max_length=120)
    work_type: str = Field(default="Construction", max_length=120)
    worker_origin: str = Field(default="", max_length=120)
    work_location: str = Field(default="", max_length=120)
    worker_language: LanguageCode = LanguageCode.HINDI
    contractor_name: str = Field(default="", max_length=120)
    contractor_language: LanguageCode = LanguageCode.KANNADA
    period_label: str = Field(min_length=1, max_length=80)
    daily_wage: Optional[Decimal] = Field(default=None, ge=0)
    working_days: Optional[Decimal] = Field(default=None, ge=0)
    overtime_payment: Optional[Decimal] = Field(default=None, ge=0)
    payment_received: Optional[Decimal] = Field(default=None, ge=0)
    confirmed_advance: Optional[Decimal] = Field(default=None, ge=0)
    unknown_fields: list[str] = Field(default_factory=list)


class CaseSummary(BaseModel):
    case_id: str
    worker_name: str
    work_type: str
    work_location: str
    period_label: str
    outstanding_amount_inr: Optional[Decimal] = None
    status: Literal["finalized", "pending_clarification"]
    evidence_count: int
    created_at: datetime


class ResolveContradictionRequest(BaseModel):
    contradiction_id: str
    confirmed_value: Decimal
    resolution_note: str = "Confirmed by worker during clarification"


class SubmitEvidenceRequest(BaseModel):
    source_type: EvidenceSourceType
    title: str
    submitted_by: str
    language: LanguageCode
    timestamp_label: str = "Just now"
    raw_text: str
    audio_timestamp_or_region: str = "00:00 - 00:15"


class ExplanationRequest(BaseModel):
    language: LanguageCode = LanguageCode.HINDI


class ExplanationResponse(BaseModel):
    language: LanguageCode
    text: str
    audio_base64: Optional[str] = None
    audio_mime_type: str = "audio/wav"
    tts_provider: Literal["sarvam-bulbul", "demo-browser-tts"] = "demo-browser-tts"


class ReminderResponse(BaseModel):
    contractor_name: str
    contractor_language: LanguageCode
    outstanding_amount_inr: Optional[Decimal] = None
    message_contractor_lang: str
    message_worker_lang: str
    message_english: str


class PrismOptionScore(BaseModel):
    label: str
    value: Decimal
    probability: float = Field(ge=0.0, le=1.0)
    rationale: str


class PrismTriageResponse(BaseModel):
    model: str = "sarvam-prism"
    question: str
    recommended_value: Decimal
    options: list[PrismOptionScore]
    provider: Literal["sarvam-prism-live", "deterministic-rules"]
    status: Literal["LIVE_VERIFIED", "FALLBACK", "UNAVAILABLE", "NOT_CONFIGURED"] = "LIVE_VERIFIED"
    fallback_used: bool = False
    fallback_reason: Optional[str] = None


class DocumentJobStatusResponse(BaseModel):
    job_id: str
    sarvam_job_id: Optional[str] = None
    case_id: str
    filename: str
    status: Literal[
        "pending",
        "processing",
        "completed",
        "partially_completed",
        "failed",
        "rejected",
    ]
    stage: Literal[
        "uploading",
        "reading_document",
        "identifying_wages",
        "checking_records",
        "ready_for_review",
        "failed",
    ]
    provider: Literal["sarvam-document-ai", "manual-fallback"] = "sarvam-document-ai"
    requires_review: bool = True
    error_detail: Optional[str] = None
    normalized_document: Optional[dict] = None
    updated_case: Optional[AuditCase] = None

