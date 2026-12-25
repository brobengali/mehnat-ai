export type LanguageCode = "hi-IN" | "kn-IN" | "en-IN";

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
  outstanding_amount_inr: number | string;
  status: "finalized" | "pending_clarification";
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
