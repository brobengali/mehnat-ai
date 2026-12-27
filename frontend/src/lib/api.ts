import type {
  AuditCase,
  EvidenceSourceType,
  ExplanationResponse,
  LanguageCode,
  PrismTriageResponse,
  ReminderResponse,
} from "@/types/audit";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function fetchDemoCase(): Promise<AuditCase> {
  return request<AuditCase>("/api/cases/demo");
}

export function resetDemoCase(): Promise<AuditCase> {
  return request<AuditCase>("/api/cases/demo/reset", { method: "POST" });
}

export function resolveContradiction(
  caseId: string,
  contradictionId: string,
  confirmedValue: number,
  resolutionNote: string
): Promise<AuditCase> {
  return request<AuditCase>(`/api/cases/${caseId}/resolve-contradiction`, {
    method: "POST",
    body: JSON.stringify({
      contradiction_id: contradictionId,
      confirmed_value: confirmedValue,
      resolution_note: resolutionNote,
    }),
  });
}

export function submitTextEvidence(
  caseId: string,
  payload: {
    source_type: EvidenceSourceType;
    title: string;
    submitted_by: string;
    language: LanguageCode;
    raw_text: string;
    audio_timestamp_or_region: string;
  }
): Promise<AuditCase> {
  return request<AuditCase>(`/api/cases/${caseId}/evidence`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchExplanation(
  caseId: string,
  language: LanguageCode
): Promise<ExplanationResponse> {
  return request<ExplanationResponse>(`/api/cases/${caseId}/explain`, {
    method: "POST",
    body: JSON.stringify({ language }),
  });
}

export function fetchReminder(caseId: string): Promise<ReminderResponse> {
  return request<ReminderResponse>(`/api/cases/${caseId}/reminder`);
}

export function runPrismTriage(
  caseId: string,
  contradictionId: string
): Promise<PrismTriageResponse> {
  return request<PrismTriageResponse>(
    `/api/cases/${caseId}/prism-triage?contradiction_id=${encodeURIComponent(contradictionId)}`,
    { method: "POST" }
  );
}

export async function submitAudioEvidence(
  caseId: string,
  formData: FormData
): Promise<AuditCase> {
  const res = await fetch(`${API_BASE}/api/cases/${caseId}/evidence/audio`, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Audio upload failed with status ${res.status}`);
  }
  return res.json() as Promise<AuditCase>;
}
