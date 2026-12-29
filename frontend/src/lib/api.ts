import type {
  AuditCase,
  CaseSummary,
  CreateCasePayload,
  EvidenceSourceType,
  ExplanationResponse,
  LanguageCode,
  PrismTriageResponse,
  ReminderResponse,
  ReminderTone,
} from "@/types/audit";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

export function getDemoSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "mehnat_demo_session_id";
  let id = window.sessionStorage.getItem(key);
  if (!id) {
    id = `s_${Math.random().toString(36).slice(2, 12)}`;
    window.sessionStorage.setItem(key, id);
  }
  return id;
}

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
    const raw = await res.text();
    let msg = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.detail) msg = parsed.detail;
    } catch {
      // keep raw
    }
    throw new Error(msg || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function fetchDemoCase(sessionId = getDemoSessionId()): Promise<AuditCase> {
  return request<AuditCase>(`/api/cases/demo?session_id=${encodeURIComponent(sessionId)}`);
}

export function resetDemoCase(sessionId = getDemoSessionId()): Promise<AuditCase> {
  return request<AuditCase>(`/api/cases/demo/reset?session_id=${encodeURIComponent(sessionId)}`, {
    method: "POST",
  });
}

export function listPersonalCases(): Promise<CaseSummary[]> {
  return request<CaseSummary[]>("/api/cases");
}

export function createPersonalCase(payload: CreateCasePayload): Promise<AuditCase> {
  return request<AuditCase>("/api/cases", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchCaseById(caseId: string, sessionId?: string): Promise<AuditCase> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  return request<AuditCase>(`/api/cases/${encodeURIComponent(caseId)}${qs}`);
}

export function deletePersonalCase(caseId: string): Promise<{ deleted: boolean; case_id: string }> {
  return request<{ deleted: boolean; case_id: string }>(`/api/cases/${encodeURIComponent(caseId)}`, {
    method: "DELETE",
  });
}

export function resolveContradiction(
  caseId: string,
  contradictionId: string,
  confirmedValue: number,
  resolutionNote: string,
  sessionId?: string
): Promise<AuditCase> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  return request<AuditCase>(`/api/cases/${encodeURIComponent(caseId)}/resolve-contradiction${qs}`, {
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
  },
  sessionId?: string
): Promise<AuditCase> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  return request<AuditCase>(`/api/cases/${encodeURIComponent(caseId)}/evidence${qs}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteEvidenceItem(
  caseId: string,
  evidenceId: string,
  sessionId?: string
): Promise<AuditCase> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  return request<AuditCase>(
    `/api/cases/${encodeURIComponent(caseId)}/evidence/${encodeURIComponent(evidenceId)}${qs}`,
    { method: "DELETE" }
  );
}

export function fetchExplanation(
  caseId: string,
  language: LanguageCode,
  sessionId?: string
): Promise<ExplanationResponse> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  return request<ExplanationResponse>(`/api/cases/${encodeURIComponent(caseId)}/explain${qs}`, {
    method: "POST",
    body: JSON.stringify({ language }),
  });
}

export function fetchReminder(
  caseId: string,
  tone: ReminderTone = "professional",
  sessionId?: string
): Promise<ReminderResponse> {
  const params = new URLSearchParams({ tone });
  if (sessionId) params.set("session_id", sessionId);
  return request<ReminderResponse>(`/api/cases/${encodeURIComponent(caseId)}/reminder?${params.toString()}`);
}

export function runPrismTriage(
  caseId: string,
  contradictionId: string,
  sessionId?: string
): Promise<PrismTriageResponse> {
  const params = new URLSearchParams({ contradiction_id: contradictionId });
  if (sessionId) params.set("session_id", sessionId);
  return request<PrismTriageResponse>(
    `/api/cases/${encodeURIComponent(caseId)}/prism-triage?${params.toString()}`,
    { method: "POST" }
  );
}

export async function submitAudioEvidence(
  caseId: string,
  formData: FormData,
  sessionId?: string
): Promise<AuditCase> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  const res = await fetch(`${API_BASE}/api/cases/${encodeURIComponent(caseId)}/evidence/audio${qs}`, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });
  if (!res.ok) {
    const raw = await res.text();
    throw new Error(raw || `Audio upload failed with status ${res.status}`);
  }
  return res.json() as Promise<AuditCase>;
}

export async function submitDocumentEvidence(
  caseId: string,
  formData: FormData,
  sessionId?: string
): Promise<AuditCase> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
  const res = await fetch(`${API_BASE}/api/cases/${encodeURIComponent(caseId)}/evidence/document${qs}`, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });
  if (!res.ok) {
    const raw = await res.text();
    let msg = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.detail) msg = parsed.detail;
    } catch {
      // keep raw
    }
    throw new Error(msg || `Document upload failed with status ${res.status}`);
  }
  return res.json() as Promise<AuditCase>;
}
