from __future__ import annotations

from decimal import Decimal

from app.engine.calculator import (
    calculate_wage_ledger,
    generate_multilingual_explanations,
)
from app.engine.contradiction import detect_contradictions
from app.models.schemas import (
    AuditCase,
    EvidenceItem,
    EvidenceSourceType,
    ExtractedFact,
    FactFieldName,
    LanguageCode,
    VerificationStatus,
)


def build_demo_case(sarvam_mode: str = "demo") -> AuditCase:
    """
    Build the flagship Bengaluru construction worker demo case:
    Ramesh Kumar (Bihar, Hindi) working under Contractor Mahesh Gowda (Bengaluru, Kannada).
    """
    evidence_items = [
        EvidenceItem(
            id="ev-contractor-voice-1",
            source_type=EvidenceSourceType.CONTRACTOR_VOICE,
            title="Contractor WhatsApp Voice Note #1",
            submitted_by="Mahesh Gowda (Contractor)",
            language=LanguageCode.KANNADA,
            timestamp_label="01 Dec, 06:42 PM",
            raw_transcript_or_ocr=(
                "ರಮೇಶ್, ನವೆಂಬರ್ ತಿಂಗಳಲ್ಲಿ ನೀನು 22 ದಿನ ಮಾತ್ರ ಕೆಲಸ ಮಾಡಿದ್ದೀಯಾ. "
                "ಓವರ್‌ಟೈಮ್ ₹2,400 ಸೇರಿ ಲೆಕ್ಕ ಹಾಕುತ್ತೇನೆ."
            ),
            english_translation=(
                "Ramesh, in November you only worked 22 days. "
                "I will include ₹2,400 for overtime in the calculation."
            ),
            media_duration_or_size="0:18",
        ),
        EvidenceItem(
            id="ev-register-1",
            source_type=EvidenceSourceType.ATTENDANCE_REGISTER,
            title="Handwritten Site Attendance Register (Nov)",
            submitted_by="Site Supervisor",
            language=LanguageCode.ENGLISH,
            timestamp_label="30 Nov, 07:15 PM",
            raw_transcript_or_ocr=(
                "Name: Ramesh Kumar | Nov 1-30 | Present ticks: 26 days | Absent: 4 days | "
                "Extra shifts: 4 half-shifts (OT ₹2,400)"
            ),
            english_translation=(
                "Name: Ramesh Kumar | Nov 1-30 | Present ticks: 26 days | Absent: 4 days | "
                "Extra shifts: 4 half-shifts (OT ₹2,400)"
            ),
            media_duration_or_size="1.4 MB (JPG)",
        ),
        EvidenceItem(
            id="ev-worker-voice-1",
            source_type=EvidenceSourceType.WORKER_VOICE,
            title="Worker Personal Voice Note (Hindi)",
            submitted_by="Ramesh Kumar (Worker)",
            language=LanguageCode.HINDI,
            timestamp_label="01 Dec, 08:10 PM",
            raw_transcript_or_ocr=(
                "Bhaiya maine poore 28 din kaam kiya hai November mein, do Sunday bhi aaya tha. "
                "Beech mein ₹2,000 advance liya tha ghar bhejne ke liye."
            ),
            english_translation=(
                "Brother, I worked a full 28 days in November, I also came on two Sundays. "
                "In between I took ₹2,000 advance to send home."
            ),
            media_duration_or_size="0:22",
        ),
        EvidenceItem(
            id="ev-agreement-1",
            source_type=EvidenceSourceType.SALARY_AGREEMENT,
            title="Site Wage Card / Agreement",
            submitted_by="Ramesh Kumar (Worker)",
            language=LanguageCode.ENGLISH,
            timestamp_label="01 Nov, 09:00 AM",
            raw_transcript_or_ocr=(
                "Mason / Helper Daily Rate: ₹850 per day (8 hours). Overtime: ₹150/hr."
            ),
            english_translation=(
                "Mason / Helper Daily Rate: ₹850 per day (8 hours). Overtime: ₹150/hr."
            ),
            media_duration_or_size="620 KB (PNG)",
        ),
        EvidenceItem(
            id="ev-upi-1",
            source_type=EvidenceSourceType.PAYMENT_SCREENSHOT,
            title="UPI Payment Screenshot #1 (PhonePe)",
            submitted_by="Ramesh Kumar (Worker)",
            language=LanguageCode.ENGLISH,
            timestamp_label="10 Nov, 02:14 PM",
            raw_transcript_or_ocr="Paid to Ramesh Kumar | ₹8,000 | UPI Ref: 431588920114 | Success",
            english_translation="Paid to Ramesh Kumar | ₹8,000 | UPI Ref: 431588920114 | Success",
            media_duration_or_size="410 KB (PNG)",
        ),
        EvidenceItem(
            id="ev-upi-2",
            source_type=EvidenceSourceType.PAYMENT_SCREENSHOT,
            title="UPI Payment Screenshot #2 (GPay)",
            submitted_by="Ramesh Kumar (Worker)",
            language=LanguageCode.ENGLISH,
            timestamp_label="20 Nov, 05:30 PM",
            raw_transcript_or_ocr="Sent to Ramesh Kumar | ₹6,000 | UPI Ref: 432590114782 | Completed",
            english_translation="Sent to Ramesh Kumar | ₹6,000 | UPI Ref: 432590114782 | Completed",
            media_duration_or_size="395 KB (PNG)",
        ),
        EvidenceItem(
            id="ev-upi-3",
            source_type=EvidenceSourceType.PAYMENT_SCREENSHOT,
            title="UPI Payment Screenshot #3 (PhonePe)",
            submitted_by="Ramesh Kumar (Worker)",
            language=LanguageCode.ENGLISH,
            timestamp_label="29 Nov, 08:05 PM",
            raw_transcript_or_ocr="Paid to Ramesh Kumar | ₹4,000 | UPI Ref: 433410229841 | Success",
            english_translation="Paid to Ramesh Kumar | ₹4,000 | UPI Ref: 433410229841 | Success",
            media_duration_or_size="430 KB (PNG)",
        ),
    ]

    raw_facts = [
        ExtractedFact(
            id="fact-days-contractor",
            field_name=FactFieldName.WORKING_DAYS,
            label="Working days",
            value=Decimal("22"),
            unit="days",
            source_id="ev-contractor-voice-1",
            source_title="Contractor WhatsApp Voice Note #1",
            source_type=EvidenceSourceType.CONTRACTOR_VOICE,
            source_language=LanguageCode.KANNADA,
            original_excerpt="ನವೆಂಬರ್ ತಿಂಗಳಲ್ಲಿ ನೀನು 22 ದಿನ ಮಾತ್ರ ಕೆಲಸ ಮಾಡಿದ್ದೀಯಾ",
            translated_excerpt="In November you only worked 22 days",
            audio_timestamp_or_region="Audio 00:02 - 00:09",
            confidence=0.92,
            verification_status=VerificationStatus.CONTRADICTED,
        ),
        ExtractedFact(
            id="fact-days-register",
            field_name=FactFieldName.WORKING_DAYS,
            label="Working days",
            value=Decimal("26"),
            unit="days",
            source_id="ev-register-1",
            source_title="Handwritten Site Attendance Register (Nov)",
            source_type=EvidenceSourceType.ATTENDANCE_REGISTER,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="Present ticks: 26 days | Absent: 4 days",
            translated_excerpt="Present ticks: 26 days | Absent: 4 days",
            audio_timestamp_or_region="Row 4, Cols 1-30 (Register Photo)",
            confidence=0.96,
            verification_status=VerificationStatus.CONTRADICTED,
        ),
        ExtractedFact(
            id="fact-days-worker",
            field_name=FactFieldName.WORKING_DAYS,
            label="Working days",
            value=Decimal("28"),
            unit="days",
            source_id="ev-worker-voice-1",
            source_title="Worker Personal Voice Note (Hindi)",
            source_type=EvidenceSourceType.WORKER_VOICE,
            source_language=LanguageCode.HINDI,
            original_excerpt="maine poore 28 din kaam kiya hai November mein",
            translated_excerpt="I worked a full 28 days in November",
            audio_timestamp_or_region="Audio 00:01 - 00:08",
            confidence=0.90,
            verification_status=VerificationStatus.CONTRADICTED,
        ),
        ExtractedFact(
            id="fact-wage-agreement",
            field_name=FactFieldName.DAILY_WAGE,
            label="Agreed daily wage",
            value=Decimal("850"),
            unit="INR",
            source_id="ev-agreement-1",
            source_title="Site Wage Card / Agreement",
            source_type=EvidenceSourceType.SALARY_AGREEMENT,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="Mason / Helper Daily Rate: ₹850 per day",
            translated_excerpt="Mason / Helper Daily Rate: ₹850 per day",
            audio_timestamp_or_region="Line 1 (Wage Card)",
            confidence=0.98,
            verification_status=VerificationStatus.VERIFIED,
        ),
        ExtractedFact(
            id="fact-ot-contractor",
            field_name=FactFieldName.OVERTIME_PAYMENT,
            label="Agreed overtime payment",
            value=Decimal("2400"),
            unit="INR",
            source_id="ev-contractor-voice-1",
            source_title="Contractor WhatsApp Voice Note #1",
            source_type=EvidenceSourceType.CONTRACTOR_VOICE,
            source_language=LanguageCode.KANNADA,
            original_excerpt="ಓವರ್‌ಟೈಮ್ ₹2,400 ಸೇರಿ ಲೆಕ್ಕ ಹಾಕುತ್ತೇನೆ",
            translated_excerpt="I will include ₹2,400 for overtime",
            audio_timestamp_or_region="Audio 00:10 - 00:17",
            confidence=0.94,
            verification_status=VerificationStatus.VERIFIED,
        ),
        ExtractedFact(
            id="fact-ot-register",
            field_name=FactFieldName.OVERTIME_PAYMENT,
            label="Agreed overtime payment",
            value=Decimal("2400"),
            unit="INR",
            source_id="ev-register-1",
            source_title="Handwritten Site Attendance Register (Nov)",
            source_type=EvidenceSourceType.ATTENDANCE_REGISTER,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="Extra shifts: 4 half-shifts (OT ₹2,400)",
            translated_excerpt="Extra shifts: 4 half-shifts (OT ₹2,400)",
            audio_timestamp_or_region="Row 4, Remarks Column",
            confidence=0.95,
            verification_status=VerificationStatus.VERIFIED,
        ),
        ExtractedFact(
            id="fact-adv-worker",
            field_name=FactFieldName.CONFIRMED_ADVANCE,
            label="Confirmed advance",
            value=Decimal("2000"),
            unit="INR",
            source_id="ev-worker-voice-1",
            source_title="Worker Personal Voice Note (Hindi)",
            source_type=EvidenceSourceType.WORKER_VOICE,
            source_language=LanguageCode.HINDI,
            original_excerpt="Beech mein ₹2,000 advance liya tha",
            translated_excerpt="In between I took ₹2,000 advance",
            audio_timestamp_or_region="Audio 00:11 - 00:19",
            confidence=0.93,
            verification_status=VerificationStatus.VERIFIED,
        ),
        ExtractedFact(
            id="fact-upi-1",
            field_name=FactFieldName.PAYMENT_RECEIVED,
            label="Payment received",
            value=Decimal("8000"),
            unit="INR",
            source_id="ev-upi-1",
            source_title="UPI Payment Screenshot #1 (PhonePe)",
            source_type=EvidenceSourceType.PAYMENT_SCREENSHOT,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="Paid to Ramesh Kumar | ₹8,000 | UPI Ref: 431588920114",
            translated_excerpt="Paid to Ramesh Kumar | ₹8,000 | UPI Ref: 431588920114",
            audio_timestamp_or_region="Amount Header (OCR)",
            confidence=0.99,
            verification_status=VerificationStatus.VERIFIED,
        ),
        ExtractedFact(
            id="fact-upi-2",
            field_name=FactFieldName.PAYMENT_RECEIVED,
            label="Payment received",
            value=Decimal("6000"),
            unit="INR",
            source_id="ev-upi-2",
            source_title="UPI Payment Screenshot #2 (GPay)",
            source_type=EvidenceSourceType.PAYMENT_SCREENSHOT,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="Sent to Ramesh Kumar | ₹6,000 | UPI Ref: 432590114782",
            translated_excerpt="Sent to Ramesh Kumar | ₹6,000 | UPI Ref: 432590114782",
            audio_timestamp_or_region="Amount Header (OCR)",
            confidence=0.98,
            verification_status=VerificationStatus.VERIFIED,
        ),
        ExtractedFact(
            id="fact-upi-3",
            field_name=FactFieldName.PAYMENT_RECEIVED,
            label="Payment received",
            value=Decimal("4000"),
            unit="INR",
            source_id="ev-upi-3",
            source_title="UPI Payment Screenshot #3 (PhonePe)",
            source_type=EvidenceSourceType.PAYMENT_SCREENSHOT,
            source_language=LanguageCode.ENGLISH,
            original_excerpt="Paid to Ramesh Kumar | ₹4,000 | UPI Ref: 433410229841",
            translated_excerpt="Paid to Ramesh Kumar | ₹4,000 | UPI Ref: 433410229841",
            audio_timestamp_or_region="Amount Header (OCR)",
            confidence=0.99,
            verification_status=VerificationStatus.VERIFIED,
        ),
    ]

    facts, contradictions = detect_contradictions(raw_facts)
    ledger = calculate_wage_ledger(facts, contradictions)
    hi, kn, en = generate_multilingual_explanations(ledger)

    return AuditCase(
        case_id="case-bengaluru-nov-2026",
        worker_name="Ramesh Kumar",
        worker_origin="Gaya, Bihar",
        work_location="Whitefield, Bengaluru",
        worker_language=LanguageCode.HINDI,
        contractor_name="Mahesh Gowda",
        contractor_language=LanguageCode.KANNADA,
        period_label="November 2026",
        evidence_items=evidence_items,
        facts=facts,
        contradictions=contradictions,
        ledger=ledger,
        explanation_text_hi=hi,
        explanation_text_kn=kn,
        explanation_text_en=en,
        sarvam_mode="live" if sarvam_mode == "live" else "demo",
        is_demo=True,
    )
