from __future__ import annotations

import json
import re
import uuid
from decimal import Decimal
from typing import Optional

import httpx

from app.config import settings
from app.models.schemas import (
    EvidenceItem,
    EvidenceSourceType,
    ExtractedFact,
    FactFieldName,
    LanguageCode,
    VerificationStatus,
)


class SarvamService:
    """
    Unified Sarvam AI client for Saaras (STT), Bulbul (TTS), Sarvam Translate,
    and Sarvam LLM extraction. Runs in Demo/Mock mode when SARVAM_API_KEY is unset.
    """

    def __init__(self) -> None:
        self.base_url = settings.sarvam_base_url.rstrip("/")
        self.api_key = settings.sarvam_api_key.strip()

    @property
    def is_live(self) -> bool:
        return settings.is_live_sarvam_enabled

    def _headers(self) -> dict[str, str]:
        return {
            "api-subscription-key": self.api_key,
            "Content-Type": "application/json",
        }

    async def translate_to_english(self, text: str, source_language: LanguageCode) -> str:
        """Translate Hindi or Kannada text to English via Sarvam Translate (or demo fallback)."""
        if source_language == LanguageCode.ENGLISH:
            return text

        if self.is_live:
            try:
                async with httpx.AsyncClient(timeout=20.0) as client:
                    resp = await client.post(
                        f"{self.base_url}/translate",
                        headers=self._headers(),
                        json={
                            "input": text,
                            "source_language_code": source_language.value,
                            "target_language_code": "en-IN",
                            "mode": "formal",
                        },
                    )
                    resp.raise_for_status()
                    data = resp.json()
                    if "translated_text" in data:
                        return data["translated_text"]
            except Exception:
                # Fall back gracefully to local demo translation if API is unreachable
                pass

        return f"[Translated from {source_language.value}] {text}"

    async def transcribe_audio(
        self, file_bytes: bytes, filename: str, language: LanguageCode
    ) -> tuple[str, str]:
        """Transcribe audio using Sarvam Saaras v2. Returns (transcript, english_translation)."""
        if self.is_live:
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    files = {"file": (filename, file_bytes, "audio/wav")}
                    data = {
                        "model": "saaras:v2",
                        "language_code": language.value,
                    }
                    resp = await client.post(
                        f"{self.base_url}/speech-to-text-translate",
                        headers={"api-subscription-key": self.api_key},
                        files=files,
                        data=data,
                    )
                    resp.raise_for_status()
                    payload = resp.json()
                    transcript = payload.get("transcript", "")
                    return transcript, transcript
            except Exception:
                pass

        demo_text = f"Demo Saaras transcription for {filename} ({language.value})"
        return demo_text, demo_text

    async def extract_facts_from_evidence(
        self,
        evidence: EvidenceItem,
        audio_timestamp_or_region: str,
    ) -> list[ExtractedFact]:
        """
        Extract structured wage/attendance/payment facts using Sarvam LLM (sarvam-m)
        when live, or deterministic multilingual pattern extraction in Demo mode.
        """
        if self.is_live:
            try:
                prompt = (
                    "Extract structured employment facts from this evidence as JSON array. "
                    "Allowed field_name values: working_days, daily_wage, overtime_payment, "
                    "payment_received, confirmed_advance. Return JSON list with keys: "
                    "field_name, value (number), unit ('days' or 'INR'), excerpt, confidence (0-1).\n"
                    f"Source: {evidence.source_title} ({evidence.source_type.value})\n"
                    f"Text: {evidence.raw_transcript_or_ocr}\n"
                    f"English: {evidence.english_translation}"
                )
                async with httpx.AsyncClient(timeout=25.0) as client:
                    resp = await client.post(
                        f"{self.base_url}/v1/chat/completions",
                        headers=self._headers(),
                        json={
                            "model": "sarvam-m",
                            "messages": [{"role": "user", "content": prompt}],
                            "temperature": 0.1,
                        },
                    )
                    resp.raise_for_status()
                    content = resp.json()["choices"][0]["message"]["content"]
                    parsed = json.loads(content)
                    facts: list[ExtractedFact] = []
                    for item in parsed:
                        fn = FactFieldName(item["field_name"])
                        facts.append(
                            ExtractedFact(
                                id=f"fact-{uuid.uuid4().hex[:8]}",
                                field_name=fn,
                                label=fn.value.replace("_", " ").title(),
                                value=Decimal(str(item["value"])),
                                unit=item.get("unit", "INR"),
                                source_id=evidence.id,
                                source_title=evidence.title,
                                source_type=evidence.source_type,
                                source_language=evidence.language,
                                original_excerpt=item.get("excerpt", evidence.raw_transcript_or_ocr),
                                translated_excerpt=evidence.english_translation,
                                audio_timestamp_or_region=audio_timestamp_or_region,
                                confidence=float(item.get("confidence", 0.88)),
                                verification_status=VerificationStatus.NEEDS_CLARIFICATION,
                            )
                        )
                    if facts:
                        return facts
            except Exception:
                pass

        return self._demo_extract_facts(evidence, audio_timestamp_or_region)

    def _demo_extract_facts(
        self, evidence: EvidenceItem, audio_timestamp_or_region: str
    ) -> list[ExtractedFact]:
        """Deterministic multilingual keyword+number extractor for Demo Mode."""
        combined = f"{evidence.raw_transcript_or_ocr} {evidence.english_translation}".lower()
        facts: list[ExtractedFact] = []

        def _add(field_name: FactFieldName, label: str, val: Decimal, unit: str, conf: float) -> None:
            facts.append(
                ExtractedFact(
                    id=f"fact-{uuid.uuid4().hex[:8]}",
                    field_name=field_name,
                    label=label,
                    value=val,
                    unit=unit,
                    source_id=evidence.id,
                    source_title=evidence.title,
                    source_type=evidence.source_type,
                    source_language=evidence.language,
                    original_excerpt=evidence.raw_transcript_or_ocr,
                    translated_excerpt=evidence.english_translation,
                    audio_timestamp_or_region=audio_timestamp_or_region,
                    confidence=conf,
                    verification_status=VerificationStatus.NEEDS_CLARIFICATION,
                )
            )

        # Working days: e.g. "26 days", "26 din", "26 ದಿನ"
        days_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:days?|din|ದಿನ|working days?)", combined)
        if days_match:
            _add(
                FactFieldName.WORKING_DAYS,
                "Working days",
                Decimal(days_match.group(1)),
                "days",
                0.91,
            )

        # Daily wage: e.g. "₹850/day", "daily wage 850", "dihadi 850"
        wage_match = re.search(
            r"(?:daily\s*wage|dihadi|ದಿನಗೂಲಿ|per\s*day|rate)[^\d₹rs.]*(?:₹|rs\.?\s*)?(\d+(?:,\d+)*(?:\.\d+)?)",
            combined,
        )
        if wage_match:
            _add(
                FactFieldName.DAILY_WAGE,
                "Agreed daily wage",
                Decimal(wage_match.group(1).replace(",", "")),
                "INR",
                0.93,
            )

        # Overtime: e.g. "overtime ₹2,400", "ot 2400"
        ot_match = re.search(
            r"(?:overtime|ot|extra\s*hours?)[^\d₹rs.]*(?:₹|rs\.?\s*)?(\d+(?:,\d+)*(?:\.\d+)?)",
            combined,
        )
        if ot_match:
            _add(
                FactFieldName.OVERTIME_PAYMENT,
                "Agreed overtime payment",
                Decimal(ot_match.group(1).replace(",", "")),
                "INR",
                0.89,
            )

        # Advance: e.g. "advance ₹2,000", "udhaar 2000"
        adv_match = re.search(
            r"(?:advance|udhaar|ಮುಂಗಡ)[^\d₹rs.]*(?:₹|rs\.?\s*)?(\d+(?:,\d+)*(?:\.\d+)?)",
            combined,
        )
        if adv_match:
            _add(
                FactFieldName.CONFIRMED_ADVANCE,
                "Confirmed advance",
                Decimal(adv_match.group(1).replace(",", "")),
                "INR",
                0.92,
            )

        # Payment received: e.g. "upi ₹1500", "paid ₹4000", "received 6000"
        if evidence.source_type == EvidenceSourceType.PAYMENT_SCREENSHOT or any(
            kw in combined for kw in ("upi", "paid", "received", "sent", "payment", "gpay", "phonepe")
        ):
            pay_match = re.search(
                r"(?:₹|rs\.?\s*)(\d+(?:,\d+)*(?:\.\d+)?)",
                combined,
            )
            if not pay_match:
                pay_match = re.search(
                    r"(?:upi|paid|received|payment|sent)[^\d]*(\d+(?:,\d+)*(?:\.\d+)?)",
                    combined,
                )
            if pay_match and not adv_match and not ot_match and not wage_match:
                _add(
                    FactFieldName.PAYMENT_RECEIVED,
                    "Payment received",
                    Decimal(pay_match.group(1).replace(",", "")),
                    "INR",
                    0.96,
                )

        return facts

    async def synthesize_speech(
        self, text: str, language: LanguageCode
    ) -> tuple[Optional[str], str]:
        """
        Generate spoken audio via Sarvam Bulbul v2 (`bulbul:v2`).
        Returns (base64_wav_or_none, provider_name).
        """
        if self.is_live:
            speaker_map = {
                LanguageCode.HINDI: "meera",
                LanguageCode.KANNADA: "maitreyi",
                LanguageCode.ENGLISH: "meera",
            }
            try:
                async with httpx.AsyncClient(timeout=25.0) as client:
                    resp = await client.post(
                        f"{self.base_url}/text-to-speech",
                        headers=self._headers(),
                        json={
                            "inputs": [text],
                            "target_language_code": language.value,
                            "speaker": speaker_map.get(language, "meera"),
                            "model": "bulbul:v2",
                            "enable_preprocessing": True,
                        },
                    )
                    resp.raise_for_status()
                    data = resp.json()
                    audios = data.get("audios") or []
                    if audios:
                        return audios[0], "sarvam-bulbul"
            except Exception:
                pass

        return None, "demo-browser-tts"


sarvam_service = SarvamService()
