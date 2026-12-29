export type LanguageCode =
  | "hi-IN"
  | "kn-IN"
  | "en-IN"
  | "bn-IN"
  | "ta-IN"
  | "te-IN"
  | "mr-IN"
  | "gu-IN"
  | "ml-IN"
  | "pa-IN"
  | "od-IN"
  | "as-IN"
  | "ur-IN"
  | "sa-IN"
  | "ks-IN"
  | "kok-IN"
  | "mai-IN"
  | "mni-IN"
  | "ne-IN"
  | "brx-IN"
  | "doi-IN"
  | "sat-IN"
  | "sd-IN";

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  ttsSupported: boolean;
  rtl?: boolean;
  fontFamily?: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी", ttsSupported: true, fontFamily: "Noto Sans Devanagari" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ", ttsSupported: true, fontFamily: "Noto Sans Kannada" },
  { code: "en-IN", label: "English", nativeLabel: "English", ttsSupported: true },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা", ttsSupported: true, fontFamily: "Noto Sans Bengali" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்", ttsSupported: true, fontFamily: "Noto Sans Tamil" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు", ttsSupported: true, fontFamily: "Noto Sans Telugu" },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी", ttsSupported: true, fontFamily: "Noto Sans Devanagari" },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી", ttsSupported: true, fontFamily: "Noto Sans Gujarati" },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം", ttsSupported: true, fontFamily: "Noto Sans Malayalam" },
  { code: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ", ttsSupported: true, fontFamily: "Noto Sans Gurmukhi" },
  { code: "od-IN", label: "Odia", nativeLabel: "ଓଡ଼ିଆ", ttsSupported: true, fontFamily: "Noto Sans Oriya" },
  { code: "as-IN", label: "Assamese", nativeLabel: "অসমীয়া", ttsSupported: false, fontFamily: "Noto Sans Bengali" },
  { code: "ur-IN", label: "Urdu", nativeLabel: "اردو", ttsSupported: false, rtl: true, fontFamily: "Noto Sans Arabic" },
  { code: "sa-IN", label: "Sanskrit", nativeLabel: "संस्कृतम्", ttsSupported: false, fontFamily: "Noto Sans Devanagari" },
  { code: "ks-IN", label: "Kashmiri", nativeLabel: "کٲشُر", ttsSupported: false, rtl: true, fontFamily: "Noto Sans Arabic" },
  { code: "kok-IN", label: "Konkani", nativeLabel: "कोंकणी", ttsSupported: false, fontFamily: "Noto Sans Devanagari" },
  { code: "mai-IN", label: "Maithili", nativeLabel: "मैथिली", ttsSupported: false, fontFamily: "Noto Sans Devanagari" },
  { code: "mni-IN", label: "Manipuri", nativeLabel: "মৈতৈলোন্", ttsSupported: false, fontFamily: "Noto Sans Bengali" },
  { code: "ne-IN", label: "Nepali", nativeLabel: "नेपाली", ttsSupported: false, fontFamily: "Noto Sans Devanagari" },
  { code: "brx-IN", label: "Bodo", nativeLabel: "बड़ो", ttsSupported: false, fontFamily: "Noto Sans Devanagari" },
  { code: "doi-IN", label: "Dogri", nativeLabel: "डोगरी", ttsSupported: false, fontFamily: "Noto Sans Devanagari" },
  { code: "sat-IN", label: "Santali", nativeLabel: "ᱥᱟᱱᱛᱟᱲᱤ", ttsSupported: false, fontFamily: "Noto Sans Ol Chiki" },
  { code: "sd-IN", label: "Sindhi", nativeLabel: "سنڌي", ttsSupported: false, rtl: true, fontFamily: "Noto Sans Arabic" },
];

export type EvidenceSourceType =
  | "contractor_voice"
  | "worker_voice"
  | "attendance_register"
  | "payment_screenshot"
  | "salary_agreement";

export type VerificationStatus =
  | "verified"
  | "needs_clarification"
  | "contradicted"
  | "rejected";

export interface EvidenceItem {
  id: string;
  source_type: EvidenceSourceType;
  title: string;
  submitted_by: string;
  language: LanguageCode;
  timestamp_label: string;
  raw_transcript_or_ocr: string;
  english_translation: string;
  media_duration_or_size: string;
}

export interface ExtractedFact {
  id: string;
  field_name: string;
  label: string;
  value: number | string;
  unit: string;
  source_id: string;
  source_title: string;
  source_type: EvidenceSourceType;
  source_language: LanguageCode;
  original_excerpt: string;
  translated_excerpt: string;
  audio_timestamp_or_region: string;
  confidence: number;
  verification_status: VerificationStatus;
}

export interface ContradictionItem {
  id: string;
  field_name: string;
  field_label: string;
  description: string;
  conflicting_facts: ExtractedFact[];
  severity: "high" | "medium" | "low";
  resolved: boolean;
  resolved_value?: number | string | null;
  resolution_note?: string | null;
  clarification_prompt_hi: string;
  clarification_prompt_kn: string;
  clarification_prompt_en: string;
}

export interface LedgerLineItem {
  particular: string;
  field_key: string;
  amount_or_value: number | string;
  formatted_value: string;
  is_currency: boolean;
  verification_status: VerificationStatus;
  supporting_fact_ids: string[];
  formula_note: string;
}

export interface WageLedger {
  working_days: number | string;
  daily_wage_inr: number | string;
  regular_earnings_inr: number | string;
  overtime_payment_inr: number | string;
  total_expected_inr: number | string;
  payment_received_inr: number | string;
  confirmed_advance_inr: number | string;
  outstanding_amount_inr: number | string | null;
  status: "finalized" | "pending_clarification";
  calculation_status?:
    | "estimated_outstanding"
    | "confirmed_by_worker"
    | "pending_evidence_review"
    | "fully_paid"
    | "potential_overpayment"
    | "insufficient_information";
  missing_required_fields?: string[];
  unresolved_contradictions_count: number;
  line_items: LedgerLineItem[];
}

export interface AuditCase {
  case_id: string;
  worker_name: string;
  worker_origin: string;
  work_location: string;
  worker_language: LanguageCode;
  contractor_name: string;
  contractor_language: LanguageCode;
  period_label: string;
  evidence_items: EvidenceItem[];
  facts: ExtractedFact[];
  contradictions: ContradictionItem[];
  ledger: WageLedger;
  explanation_text_hi: string;
  explanation_text_kn: string;
  explanation_text_en: string;
  sarvam_mode: "live" | "demo";
  is_demo?: boolean;
  work_type?: string;
  unknown_fields?: string[];
  created_at?: string;
}

export type ReminderTone = "friendly" | "professional" | "firm";

export interface CaseSummary {
  case_id: string;
  worker_name: string;
  work_type: string;
  work_location: string;
  period_label: string;
  outstanding_amount_inr: number | null;
  status: "finalized" | "pending_clarification";
  evidence_count: number;
  created_at: string;
}

export interface CreateCasePayload {
  worker_name: string;
  work_type?: string;
  worker_origin?: string;
  work_location?: string;
  worker_language: LanguageCode;
  contractor_name?: string;
  contractor_language?: LanguageCode;
  period_label: string;
  daily_wage?: number | null;
  working_days?: number | null;
  overtime_payment?: number | null;
  payment_received?: number | null;
  confirmed_advance?: number | null;
  unknown_fields?: string[];
}

export interface ExplanationResponse {
  language: LanguageCode;
  text: string;
  audio_base64?: string | null;
  audio_mime_type: string;
  tts_provider: "sarvam-bulbul" | "demo-browser-tts";
}

export interface ReminderResponse {
  contractor_name: string;
  contractor_language: LanguageCode;
  outstanding_amount_inr: number | string;
  message_contractor_lang: string;
  message_worker_lang: string;
  message_english: string;
}

export interface PrismOptionScore {
  label: string;
  value: number | string;
  probability: number;
  rationale: string;
}

export interface PrismTriageResponse {
  model: string;
  question: string;
  recommended_value: number | string;
  options: PrismOptionScore[];
  provider: "sarvam-prism-live" | "sarvam-prism-fallback";
}
