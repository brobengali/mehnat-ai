"use client";

import { useRef, useState } from "react";
import {
  LANGUAGE_OPTIONS,
  type EvidenceItem,
  type EvidenceSourceType,
  type ExtractedFact,
  type LanguageCode,
} from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import { LanguageBadge, VerificationBadge } from "./StatusBadge";
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileText,
  Mic,
  Plus,
  ReceiptIndianRupee,
  Square,
  Upload,
  X,
} from "lucide-react";

interface Props {
  evidenceItems: EvidenceItem[];
  facts: ExtractedFact[];
  onSubmitTextEvidence: (payload: {
    source_type: EvidenceSourceType;
    title: string;
    submitted_by: string;
    language: LanguageCode;
    raw_text: string;
    audio_timestamp_or_region: string;
  }) => Promise<void>;
  onSubmitAudioEvidence: (formData: FormData) => Promise<void>;
  loading: boolean;
  copy: UIStrings;
}

type FilterKey = "all" | "voice" | "attendance" | "payments" | "agreements";

const SOURCE_ICON: Record<EvidenceSourceType, typeof Mic> = {
  contractor_voice: Mic,
  worker_voice: Mic,
  attendance_register: ClipboardList,
  payment_screenshot: ReceiptIndianRupee,
  salary_agreement: FileText,
};

export function EvidencePanel({
  evidenceItems,
  facts,
  onSubmitTextEvidence,
  onSubmitAudioEvidence,
  loading,
  copy,
}: Props) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [modalOpen, setModalOpen] = useState(false);

  // Modal state (preserved on error)
  const [inputMode, setInputMode] = useState<"text" | "audio">("text");
  const [sourceType, setSourceType] =
    useState<EvidenceSourceType>("payment_screenshot");
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const filteredItems = evidenceItems.filter((ev) => {
    if (filter === "all") return true;
    if (filter === "voice") {
      return (
        ev.source_type === "contractor_voice" ||
        ev.source_type === "worker_voice"
      );
    }
    if (filter === "attendance") return ev.source_type === "attendance_register";
    if (filter === "payments") return ev.source_type === "payment_screenshot";
    if (filter === "agreements") return ev.source_type === "salary_agreement";
    return true;
  });

  function getVerificationForEvidence(evId: string) {
    const linked = facts.filter((f) => f.source_id === evId);
    if (linked.length === 0) return null;
    if (linked.some((f) => f.verification_status === "contradicted")) {
      return "contradicted" as const;
    }
    if (linked.every((f) => f.verification_status === "verified")) {
      return "verified" as const;
    }
    if (linked.every((f) => f.verification_status === "rejected")) {
      return "rejected" as const;
    }
    return "needs_clarification" as const;
  }

  async function startRecording() {
    setFormError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const recorded = new File([blob], "recorded-voice-note.webm", {
          type: "audio/webm",
        });
        setAudioFile(recorded);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setFormError("Microphone access denied or unavailable in this browser.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setFormError(null);

    if (!title.trim()) {
      setFormError("Please enter a title for this record.");
      return;
    }

    try {
      if (inputMode === "text") {
        if (!rawText.trim()) {
          setFormError("Please enter the transcript or payment details.");
          return;
        }
        await onSubmitTextEvidence({
          source_type: sourceType,
          title: title.trim(),
          submitted_by:
            sourceType === "contractor_voice" ? "Contractor" : "Worker",
          language,
          raw_text: rawText.trim(),
          audio_timestamp_or_region: sourceType.includes("voice")
            ? "Audio 00:00 - 00:15"
            : "Submitted record",
        });
      } else {
        if (!audioFile) {
          setFormError("Please record a voice note or choose an audio file.");
          return;
        }
        const fd = new FormData();
        fd.append("file", audioFile);
        fd.append("source_type", sourceType);
        fd.append("title", title.trim());
        fd.append(
          "submitted_by",
          sourceType === "contractor_voice" ? "Contractor" : "Worker"
        );
        fd.append("language", language);
        await onSubmitAudioEvidence(fd);
      }

      // Clear only on success
      setTitle("");
      setRawText("");
      setAudioFile(null);
      setModalOpen(false);
    } catch (err) {
      // Preserve form draft on failure
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not submit evidence. Your draft has been preserved."
      );
    }
  }

  const filterOptions: { key: FilterKey; label: string }[] = [
    { key: "all", label: copy.evidence.filters.all },
    { key: "voice", label: copy.evidence.filters.voice },
    { key: "attendance", label: copy.evidence.filters.attendance },
    { key: "payments", label: copy.evidence.filters.payments },
    { key: "agreements", label: copy.evidence.filters.agreements },
  ];

  return (
    <>
      <section
        id="evidence"
        className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden"
      >
        <div className="border-b border-[#E2E8F0] px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#101828]">
              {copy.evidence.heading} ({evidenceItems.length})
            </h2>
            <p className="text-xs text-[#475467] mt-0.5">
              {copy.evidence.subheading}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#0F2454] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {copy.evidence.addBtn}
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#E2E8F0] bg-[#F5F7FB] px-5 py-2.5 sm:px-6">
          {filterOptions.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilter(opt.key)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0F2454] text-white"
                    : "bg-white text-[#475467] border border-[#E2E8F0] hover:text-[#101828]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Evidence List */}
        {filteredItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#475467]">
            {copy.evidence.emptyFilter}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredItems.map((ev) => {
              const Icon = SOURCE_ICON[ev.source_type] || FileText;
              const expanded = !!expandedIds[ev.id];
              const status = getVerificationForEvidence(ev.id);

              return (
                <div key={ev.id} className="px-5 py-4 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F7FB] text-[#0F2454] border border-[#E2E8F0]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#101828] truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-[#475467] mt-0.5">
                          {ev.submitted_by} • {ev.timestamp_label}
                          {ev.media_duration_or_size
                            ? ` • ${ev.media_duration_or_size}`
                            : ""}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <LanguageBadge language={ev.language} />
                          {status && <VerificationBadge status={status} />}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [ev.id]: !prev[ev.id],
                        }))
                      }
                      aria-expanded={expanded}
                      aria-label={expanded ? "Collapse evidence" : "Expand evidence"}
                      className="min-h-[40px] min-w-[40px] shrink-0 rounded-lg flex items-center justify-center text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
                    >
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-3 ml-12 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-3.5 text-xs">
                      <div>
                        <span className="font-semibold text-[#475467]">
                          {copy.evidence.originalLabel}:
                        </span>
                        <p className="mt-1 text-[#101828]">
                          {ev.raw_transcript_or_ocr}
                        </p>
                      </div>
                      {ev.language !== "en-IN" && (
                        <div className="border-t border-[#E2E8F0] pt-2">
                          <span className="font-semibold text-[#475467]">
                            {copy.evidence.translationLabel}:
                          </span>
                          <p className="mt-1 text-[#475467]">
                            {ev.english_translation}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Evidence Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-evidence-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2454]/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="add-evidence-title"
                className="text-base font-bold text-[#101828]"
              >
                {copy.evidence.addBtn}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Input Mode Tabs (Text vs Audio) */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F5F7FB] p-1 border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setInputMode("text")}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  inputMode === "text"
                    ? "bg-white text-[#0F2454] shadow-2xs"
                    : "text-[#475467]"
                }`}
              >
                Text / Transcript
              </button>
              <button
                type="button"
                onClick={() => setInputMode("audio")}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  inputMode === "audio"
                    ? "bg-white text-[#0F2454] shadow-2xs"
                    : "text-[#475467]"
                }`}
              >
                Voice Recording / Audio
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#475467] mb-1">
                    Record Type
                  </label>
                  <select
                    value={sourceType}
                    onChange={(e) =>
                      setSourceType(e.target.value as EvidenceSourceType)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#101828]"
                  >
                    <option value="payment_screenshot">UPI Payment Record</option>
                    <option value="contractor_voice">Contractor Voice Note</option>
                    <option value="worker_voice">Worker Voice Note</option>
                    <option value="attendance_register">Attendance Register</option>
                    <option value="salary_agreement">Salary Agreement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#475467] mb-1">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#101828]"
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label} ({opt.nativeLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#475467] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. UPI Payment #4 (PhonePe)"
                  className="min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#101828]"
                />
              </div>

              {inputMode === "text" ? (
                <div>
                  <label className="block text-xs font-semibold text-[#475467] mb-1">
                    Transcript or Payment Details
                  </label>
                  <textarea
                    rows={3}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="e.g. Paid to Ramesh Kumar UPI ₹1,500 Ref 433998112"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#101828]"
                  />
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {!recording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2454] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                      >
                        <Mic className="h-4 w-4" />
                        Record Voice
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Square className="h-4 w-4" />
                        Stop Recording
                      </button>
                    )}

                    <label className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#101828] hover:bg-slate-50 cursor-pointer">
                      <Upload className="h-4 w-4" />
                      Upload Audio File
                      <input
                        type="file"
                        accept="audio/*"
                        className="sr-only"
                        onChange={(e) =>
                          setAudioFile(e.target.files?.[0] || null)
                        }
                      />
                    </label>
                  </div>

                  {audioFile && (
                    <p className="text-xs font-medium text-[#047857]">
                      Ready to upload: {audioFile.name} (
                      {Math.max(1, Math.round(audioFile.size / 1024))} KB)
                    </p>
                  )}
                </div>
              )}

              {formError && (
                <p className="rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/5 px-3 py-2 text-xs text-[#B91C1C]">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
                >
                  {copy.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white hover:bg-[#0F2454] disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Saving..." : "Save & Recalculate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
