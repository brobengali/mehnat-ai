"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  HelpCircle,
  History,
  Home,
  Languages,
  Loader2,
  MessageSquare,
  PlusCircle,
  RotateCcw,
  Scale,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  type AuditCase,
  type LanguageCode,
  type PrismTriageResponse,
  type ReminderResponse,
  type ReminderTone,
} from "@/types/audit";
import { useLanguage } from "@/components/LanguageProvider";
import { BrandLogo } from "@/components/BrandLogo";
import {
  deleteEvidenceItem,
  fetchExplanation,
  fetchReminder,
  resolveContradiction,
  runPrismTriage,
} from "@/lib/api";
import { VoiceRecorderPanel } from "./VoiceRecorderPanel";
import { EvidenceUploadPanel } from "./EvidenceUploadPanel";
import { WageStatementCard } from "./WageStatementCard";
import { ToastContainer, type ToastItem } from "@/components/ui/Toast";

function formatInr(val: number): string {
  const abs = Math.abs(val);
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(abs);
  return val < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

interface Props {
  initialCase: AuditCase;
  isDemo?: boolean;
  sessionId?: string;
  onRestartDemo?: () => Promise<void>;
}

const DEMO_STEPS = [
  "1. Meet Ramesh: construction worker from Gaya in Bengaluru.",
  "2. Review his 3 conflicting sources (Kannada voice, register, Hindi voice).",
  "3. Notice how the ledger pauses before finalizing.",
  "4. Compare financial outcomes (22 vs 26 vs 28 days).",
  "5. Confirm working days below to finalize.",
  "6. Inspect the digital wage statement.",
  "7. Listen to the explanation in your language.",
  "8. Prepare a respectful WhatsApp payment reminder.",
];

export function WorkerDashboard({
  initialCase,
  isDemo = false,
  sessionId,
  onRestartDemo,
}: Props) {
  const { language, setLanguage, copy, t } = useLanguage();
  const [techOpen, setTechOpen] = useState(false);
  const [techCalls, setTechCalls] = useState<Array<{ product: string; model: string; endpoint: string; language: string; latency_ms: number; status: string }>>([]);
  const [auditCase, setAuditCase] = useState<AuditCase>(initialCase);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [addRecordsOpen, setAddRecordsOpen] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState<number>(isDemo ? 0 : -1);

  // Audio explanation state
  const [audioState, setAudioState] = useState<"idle" | "loading" | "playing">("idle");
  const [syncedText, setSyncedText] = useState(initialCase.explanation_text_hi);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Conflict resolution state
  const [selectedDays, setSelectedDays] = useState<number | null>(null);
  const [customDays, setCustomDays] = useState("");
  const [resolving, setResolving] = useState(false);
  const [prismData, setPrismData] = useState<PrismTriageResponse | null>(null);
  const [prismLoading, setPrismLoading] = useState(false);

  // Reminder state
  const [tone, setTone] = useState<ReminderTone>("professional");
  const [reminder, setReminder] = useState<ReminderResponse | null>(null);
  const [editedMsg, setEditedMsg] = useState("");
  const [waConfirmOpen, setWaConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setAuditCase(initialCase);
  }, [initialCase]);

  const addToast = (type: ToastItem["type"], message: string) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioState("idle");
  }

  // Synchronize explanation text whenever language or ledger changes
  useEffect(() => {
    stopAudio();
    const base =
      language === "hi-IN"
        ? auditCase.explanation_text_hi
        : language === "kn-IN"
          ? auditCase.explanation_text_kn
          : auditCase.explanation_text_en;

    if (language === "hi-IN" || language === "kn-IN" || language === "en-IN") {
      setSyncedText(base);
      return;
    }

    let cancelled = false;
    setSyncedText(base);
    fetchExplanation(auditCase.case_id, language, sessionId)
      .then((res) => {
        if (!cancelled && res.text) setSyncedText(res.text);
      })
      .catch(() => {
        if (!cancelled) setSyncedText(base);
      });

    return () => {
      cancelled = true;
    };
  }, [
    language,
    auditCase.case_id,
    auditCase.explanation_text_hi,
    auditCase.explanation_text_kn,
    auditCase.explanation_text_en,
    sessionId,
  ]);

  async function handleListen() {
    if (audioState === "playing") {
      stopAudio();
      return;
    }
    setAudioState("loading");
    try {
      const resp = await fetchExplanation(auditCase.case_id, language, sessionId);
      setSyncedText(resp.text);
      if (resp.audio_base64) {
        const audio = new Audio(`data:${resp.audio_mime_type};base64,${resp.audio_base64}`);
        audioRef.current = audio;
        audio.onended = () => setAudioState("idle");
        audio.onerror = () => setAudioState("idle");
        await audio.play();
        setAudioState("playing");
        return;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(resp.text);
        utter.lang = language;
        utter.rate = 0.95;
        utter.onend = () => setAudioState("idle");
        utter.onerror = () => setAudioState("idle");
        window.speechSynthesis.speak(utter);
        setAudioState("playing");
      } else {
        setAudioState("idle");
      }
    } catch {
      setAudioState("idle");
      addToast("error", "Could not play audio explanation right now.");
    }
  }

  const unresolvedContra = auditCase.contradictions.find((c) => !c.resolved);
  const { ledger } = auditCase;

  function computeImpact(days: number): number {
    const reg = days * Number(ledger.daily_wage_inr);
    const total = reg + Number(ledger.overtime_payment_inr);
    return total - Number(ledger.payment_received_inr) - Number(ledger.confirmed_advance_inr);
  }

  async function handleConfirmDays(days: number, note: string) {
    if (!unresolvedContra) return;
    setResolving(true);
    try {
      const updated = await resolveContradiction(
        auditCase.case_id,
        unresolvedContra.id,
        days,
        note,
        sessionId
      );
      setAuditCase(updated);
      addToast("success", `Confirmed ${days} working days. Wage statement updated.`);
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Invalid working days.");
    } finally {
      setResolving(false);
    }
  }

  async function handlePrismCompare() {
    if (!unresolvedContra) return;
    setPrismLoading(true);
    try {
      const res = await runPrismTriage(auditCase.case_id, unresolvedContra.id, sessionId);
      setPrismData(res);
    } catch {
      addToast("error", "Could not run reliability comparison.");
    } finally {
      setPrismLoading(false);
    }
  }

  async function handleDeleteEvidence(evId: string) {
    try {
      const updated = await deleteEvidenceItem(auditCase.case_id, evId, sessionId);
      setAuditCase(updated);
      addToast("info", "Record removed and balance recalculated.");
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Could not delete record.");
    }
  }

  async function handleLoadReminder(chosenTone: ReminderTone = tone) {
    try {
      const r = await fetchReminder(auditCase.case_id, chosenTone, sessionId);
      setReminder(r);
      setEditedMsg(r.message_contractor_lang);
    } catch {
      addToast("error", "Could not draft payment reminder.");
    }
  }

  const langMeta = LANGUAGE_OPTIONS.find((l) => l.code === language);

  return (
    <div className="min-h-screen bg-[#FAF8F3] pb-24 sm:pb-12">
      {/* Sample Demo Banner */}
      {isDemo && (
        <div className="bg-[#102A43] text-white px-4 py-2.5 text-xs sm:text-sm">
          <div className="mx-auto max-w-[1280px] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#F59E32] px-2 py-0.5 text-xs font-bold text-[#081F33]">
                SAMPLE DEMO
              </span>
              <span>
                Ramesh Kumar&apos;s illustrative case •{" "}
                {auditCase.sarvam_mode === "live"
                  ? "Live Sarvam AI connected"
                  : "Simulated offline demo mode"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {onRestartDemo && (
                <button
                  type="button"
                  onClick={onRestartDemo}
                  className="inline-flex items-center gap-1 font-semibold text-[#F59E32] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restart demo
                </button>
              )}
              <Link href="/start" className="font-semibold underline hover:text-[#F59E32]">
                Start my own case →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Worker Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DFE5E8] bg-white/95 backdrop-blur-md print:hidden">
        <div className="mx-auto max-w-[1280px] px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href={isDemo ? "/" : "/app/history"} aria-label="Home">
              <BrandLogo size="sm" showWordmark={false} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-extrabold text-[#102A43]">
                {auditCase.worker_name}
              </h1>
              <p className="truncate text-xs text-[#526574]">
                {auditCase.period_label} • {auditCase.work_location || auditCase.work_type || "Wage Check"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-2.5">
              <Languages className="h-4 w-4 text-[#526574] shrink-0" />
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="min-h-[36px] max-w-[110px] sm:max-w-[140px] bg-transparent text-xs font-semibold text-[#142B3C] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.label})
                  </option>
                ))}
              </select>
            </div>

            <Link
              href="/help"
              aria-label="Help"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#DFE5E8] bg-white text-[#102A43] hover:bg-[#FAF8F3]"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-4 py-6 sm:px-6 space-y-6">
        {/* Optional Demo Guided Walkthrough */}
        {isDemo && walkthroughStep >= 0 && (
          <div className="rounded-2xl border border-[#F59E32]/50 bg-white p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#A84B08]">
                Guided Walkthrough ({walkthroughStep + 1} / {DEMO_STEPS.length})
              </span>
              <p className="text-sm sm:text-base font-semibold text-[#102A43]">
                {DEMO_STEPS[walkthroughStep]}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {walkthroughStep < DEMO_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setWalkthroughStep((s) => s + 1)}
                  className="min-h-[40px] rounded-xl bg-[#102A43] px-4 text-xs font-bold text-white cursor-pointer"
                >
                  Next step
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setWalkthroughStep(-1)}
                className="min-h-[40px] rounded-xl border border-[#DFE5E8] px-3 text-xs font-semibold text-[#526574] cursor-pointer"
              >
                Skip walkthrough
              </button>
            </div>
          </div>
        )}

        {/* Primary Financial Hero Card (WhatsApp/UPI Simplicity) */}
        <section className="rounded-2xl border border-[#102A43]/15 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-semibold text-[#526574]">
              {ledger.calculation_status === "insufficient_information" ||
              ledger.outstanding_amount_inr === null
                ? t.dashboard.insufficientBalance
                : ledger.status === "finalized"
                  ? t.dashboard.confirmedBalance
                  : t.dashboard.estimatedBalance}
            </span>
            <span
              className={`self-start rounded-full px-3 py-1 text-xs font-bold ${
                ledger.status === "finalized"
                  ? "bg-[#E8F7EF] text-[#087A55]"
                  : "bg-[#F59E32]/20 text-[#A84B08]"
              }`}
            >
              {ledger.status === "finalized"
                ? copy.worker.statusFinalized
                : copy.worker.statusPending}
            </span>
          </div>

          {ledger.calculation_status === "insufficient_information" ||
          ledger.outstanding_amount_inr === null ? (
            <div className="rounded-2xl border border-[#F59E32]/40 bg-[#FAF8F3] p-5">
              <p className="text-lg font-bold text-[#A84B08]">{t.dashboard.insufficientBalance}</p>
              <p className="text-sm text-[#526574] mt-1">
                Missing required: {(ledger.missing_required_fields || ["daily_wage", "working_days"]).join(", ")}
              </p>
            </div>
          ) : (
            <div className="text-5xl sm:text-6xl font-extrabold tracking-tight text-[#102A43] tabular-nums">
              {formatInr(Number(ledger.outstanding_amount_inr))}
            </div>
          )}

          {/* 3 Large Primary Actions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleListen}
              disabled={audioState === "loading"}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#F59E32] px-4 text-sm sm:text-base font-bold text-[#081F33] hover:bg-[#e58e22] cursor-pointer"
            >
              {audioState === "loading" ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : audioState === "playing" ? (
                <Square className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
              <span>{audioState === "playing" ? t.dashboard.stopBtn : t.dashboard.listenBtn}</span>
            </button>

            <a
              href="#conflict-section"
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-sm sm:text-base font-bold text-[#102A43] hover:bg-white"
            >
              <Scale className="h-5 w-5 text-[#A84B08]" />
              <span>{t.dashboard.reviewAttendance}</span>
            </a>

            <button
              type="button"
              onClick={() => setAddRecordsOpen((v) => !v)}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-sm sm:text-base font-bold text-[#102A43] hover:bg-white cursor-pointer"
            >
              <PlusCircle className="h-5 w-5 text-[#087A55]" />
              <span>{t.dashboard.addRecord}</span>
            </button>
          </div>

          {/* Synced Voice Explanation Box */}
          <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 space-y-1">
            <p className="text-xs font-semibold text-[#526574]">
              {langMeta ? `${langMeta.nativeLabel} (${langMeta.label})` : "Hindi"}
            </p>
            <p className="text-base text-[#142B3C] leading-relaxed">{syncedText}</p>
          </div>

          {/* Simple 4-line Summary */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-t border-[#DFE5E8] pt-5 tabular-nums">
            <div>
              <p className="text-xs font-medium text-[#526574]">{t.dashboard.totalEarnings}</p>
              <p className="mt-0.5 text-lg font-bold text-[#102A43]">
                {formatInr(Number(ledger.total_expected_inr))}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#526574]">{t.dashboard.amountReceived}</p>
              <p className="mt-0.5 text-lg font-bold text-[#087A55]">
                {formatInr(Number(ledger.payment_received_inr))}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#526574]">{t.dashboard.advance}</p>
              <p className="mt-0.5 text-lg font-bold text-[#102A43]">
                {formatInr(Number(ledger.confirmed_advance_inr))}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#526574]">{t.dashboard.remainingBalance}</p>
              <p className="mt-0.5 text-lg font-extrabold text-[#A84B08]">
                {ledger.outstanding_amount_inr === null
                  ? "—"
                  : formatInr(Number(ledger.outstanding_amount_inr))}
              </p>
            </div>
          </div>

          {/* Expandable Detailed Audit Breakdown */}
          <div>
            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102A43] hover:text-[#A84B08] cursor-pointer"
            >
              <span>{detailsOpen ? t.dashboard.hideDetails : t.dashboard.viewDetails}</span>
              {detailsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {detailsOpen && (
              <div className="mt-4 space-y-3 border-t border-[#DFE5E8] pt-4">
                <h3 className="text-sm font-bold text-[#102A43]">
                  Attached Evidence ({auditCase.evidence_items.length})
                </h3>
                {auditCase.evidence_items.length === 0 ? (
                  <p className="text-sm text-[#526574]">No evidence records attached yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {auditCase.evidence_items.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-bold text-[#102A43]">{ev.title}</p>
                          <p className="text-sm text-[#142B3C]">{ev.raw_transcript_or_ocr}</p>
                          {ev.english_translation !== ev.raw_transcript_or_ocr && (
                            <p className="text-xs text-[#526574]">
                              Translation: {ev.english_translation}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvidence(ev.id)}
                          aria-label={`Delete ${ev.title}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#B42318] hover:bg-white cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Conflict Resolution Section */}
        {unresolvedContra && (
          <section
            id="conflict-section"
            className="rounded-2xl border-2 border-[#F59E32] bg-white p-5 sm:p-8 space-y-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-[#F59E32]/20 px-3 py-0.5 text-xs font-bold text-[#A84B08]">
                  Attendance Review Needed
                </span>
                <h2 className="text-2xl font-extrabold text-[#102A43]">
                  How many days did you actually work?
                </h2>
                <p className="text-sm text-[#526574]">
                  Different records show different days. Select the accurate
                  count—confidence scores show OCR/audio clarity, not factual truth.
                </p>
              </div>

              <button
                type="button"
                onClick={handlePrismCompare}
                disabled={prismLoading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-xs font-bold text-[#102A43] hover:bg-white cursor-pointer shrink-0"
              >
                {prismLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#A84B08]" />
                )}
                Compare reliability
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {unresolvedContra.conflicting_facts.map((fact) => {
                const daysVal = Number(fact.value);
                const estBal = computeImpact(daysVal);
                const isPicked = selectedDays === daysVal;
                return (
                  <button
                    key={fact.id}
                    type="button"
                    onClick={() => {
                      setSelectedDays(daysVal);
                      setCustomDays("");
                    }}
                    className={`rounded-xl border p-4 text-left transition-colors cursor-pointer space-y-2 ${
                      isPicked
                        ? "border-[#102A43] bg-[#FAF8F3] ring-2 ring-[#102A43]"
                        : "border-[#DFE5E8] bg-white hover:border-[#102A43]/40"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#526574]">
                      {fact.source_title}
                    </p>
                    <p className="text-2xl font-extrabold text-[#102A43] tabular-nums">
                      {daysVal} days
                    </p>
                    <p className="text-sm font-bold text-[#A84B08] tabular-nums">
                      Est. balance {formatInr(estBal)}
                    </p>
                    <p className="text-xs text-[#526574] line-clamp-2">
                      {fact.translated_excerpt}
                    </p>
                  </button>
                );
              })}
            </div>

            {prismData && (
              <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 text-xs text-[#526574] space-y-1">
                <p className="font-bold text-[#102A43]">
                  Sarvam Prism Readability Comparison (advisory only):
                </p>
                {prismData.options.map((o) => (
                  <p key={o.label}>
                    • {o.label}: {Math.round(o.probability * 100)}% signal clarity — {o.rationale}
                  </p>
                ))}
              </div>
            )}

            {/* Custom days + Unsure / Review later */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="custom-days-input" className="block text-xs font-semibold text-[#526574] mb-1">
                  Or enter another number of days
                </label>
                <input
                  id="custom-days-input"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={31}
                  placeholder="e.g. 25"
                  value={customDays}
                  onChange={(e) => {
                    setCustomDays(e.target.value);
                    setSelectedDays(null);
                  }}
                  className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums"
                />
              </div>

              <button
                type="button"
                disabled={resolving || (selectedDays === null && !customDays)}
                onClick={() => {
                  const val = selectedDays ?? Number(customDays);
                  handleConfirmDays(val, `Confirmed ${val} days by worker`);
                }}
                className="min-h-[48px] rounded-xl bg-[#102A43] px-6 text-sm font-bold text-white hover:bg-[#081F33] disabled:opacity-50 cursor-pointer"
              >
                {resolving ? "Confirming…" : "Confirm working days"}
              </button>

              <button
                type="button"
                onClick={() => addToast("info", "Kept as unresolved. You can confirm anytime later.")}
                className="min-h-[48px] rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-sm font-semibold text-[#526574] cursor-pointer"
              >
                I am unsure / Review later
              </button>
            </div>
          </section>
        )}

        {/* Voice-First & 4-Action Evidence Upload */}
        <div id="add-records" className={addRecordsOpen ? "space-y-6" : "space-y-6"}>
          <VoiceRecorderPanel
            caseId={auditCase.case_id}
            sessionId={sessionId}
            defaultLanguage={language}
            submittedBy={auditCase.worker_name}
            onUpdated={setAuditCase}
            onToast={addToast}
          />
          <EvidenceUploadPanel
            caseId={auditCase.case_id}
            sessionId={sessionId}
            defaultLanguage={language}
            submittedBy={auditCase.worker_name}
            onUpdated={setAuditCase}
            onToast={addToast}
          />
        </div>

        {/* Final Wage Statement */}
        <WageStatementCard
          auditCase={auditCase}
          isListening={audioState === "playing"}
          onListen={handleListen}
          onEditCalculation={() => {
            setAddRecordsOpen(true);
            document.getElementById("add-records")?.scrollIntoView({ behavior: "smooth" });
          }}
        />

        {/* WhatsApp Payment Reminder */}
        <section className="rounded-2xl border border-[#DFE5E8] bg-white p-5 sm:p-8 space-y-5 print:hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#102A43]">
                Respectful WhatsApp Payment Reminder
              </h2>
              <p className="text-sm text-[#526574]">
                Nothing is sent automatically. Review and edit before opening WhatsApp.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Reminder tone"
                value={tone}
                onChange={(e) => {
                  const t = e.target.value as ReminderTone;
                  setTone(t);
                  if (reminder) handleLoadReminder(t);
                }}
                className="min-h-[44px] rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-3 text-sm font-semibold text-[#142B3C]"
              >
                <option value="friendly">Friendly tone</option>
                <option value="professional">Professional tone</option>
                <option value="firm">Firm &amp; respectful tone</option>
              </select>

              <button
                type="button"
                onClick={() => handleLoadReminder(tone)}
                className="min-h-[44px] rounded-xl bg-[#102A43] px-4 text-sm font-bold text-white cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 inline mr-1.5" />
                Draft message
              </button>
            </div>
          </div>

          {reminder && (
            <div className="space-y-4">
              <textarea
                rows={4}
                value={editedMsg}
                onChange={(e) => setEditedMsg(e.target.value)}
                aria-label="Editable WhatsApp reminder message"
                className="w-full rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 text-base text-[#142B3C]"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(editedMsg);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#102A43] cursor-pointer"
                >
                  {copied ? <Check className="h-4 w-4 text-[#087A55]" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy message"}
                </button>

                <button
                  type="button"
                  onClick={() => setWaConfirmOpen(true)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#087A55] px-5 text-sm font-bold text-white cursor-pointer"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open WhatsApp
                </button>
              </div>
            </div>
          )}
        </section>
        {/* Collapsible Technical Panel for Judges */}
        <section className="rounded-2xl border border-[#DFE5E8] bg-white p-5 print:hidden">
          <button
            type="button"
            onClick={() => {
              const next = !techOpen;
              setTechOpen(next);
              if (next) {
                const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");
                fetch(`${base}/api/cases/${encodeURIComponent(auditCase.case_id)}/telemetry`)
                  .then((r) => r.json())
                  .then((d) => setTechCalls(d.calls || []))
                  .catch(() => {});
              }
            }}
            className="w-full flex items-center justify-between text-sm font-bold text-[#102A43] cursor-pointer"
          >
            <span>Technical Audit Log (Sarvam AI Services &amp; Provider Status)</span>
            {techOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {techOpen && (
            <div className="mt-4 space-y-2 text-xs text-[#526574]">
              <p>
                Provider mode: <strong className="text-[#102A43]">{auditCase.sarvam_mode === "live" ? "Live Sarvam API" : "Offline / Demo Fallback"}</strong>
              </p>
              {techCalls.length === 0 ? (
                <p>No live API calls recorded in this session yet (trigger audio, document upload, or Prism triage to inspect live latency).</p>
              ) : (
                <div className="space-y-1.5">
                  {techCalls.map((c, i) => (
                    <div key={i} className="rounded-lg border border-[#DFE5E8] bg-[#FAF8F3] px-3 py-2 flex justify-between">
                      <span><strong>{c.product}</strong> ({c.model}) • {c.endpoint} [{c.language}]</span>
                      <span className="tabular-nums">{c.latency_ms}ms • {c.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* WhatsApp Explicit Confirmation Modal */}
      {waConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081F33]/60 p-4"
        >
          <div className="max-w-md w-full rounded-2xl bg-white p-6 space-y-4 border border-[#DFE5E8]">
            <h3 id="wa-modal-title" className="text-lg font-extrabold text-[#102A43]">
              Open WhatsApp with this message?
            </h3>
            <p className="text-sm text-[#526574]">
              Recipient: <strong>{auditCase.contractor_name}</strong>. WhatsApp will open
              with your drafted message. No message is sent until you tap Send inside WhatsApp.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWaConfirmOpen(false)}
                className="min-h-[44px] rounded-xl border border-[#DFE5E8] px-4 text-sm font-semibold text-[#526574] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setWaConfirmOpen(false);
                  window.open(
                    `https://wa.me/?text=${encodeURIComponent(editedMsg)}`,
                    "_blank",
                    "noopener,noreferrer"
                  );
                }}
                className="min-h-[44px] rounded-xl bg-[#087A55] px-5 text-sm font-bold text-white cursor-pointer"
              >
                Continue to WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[#DFE5E8] bg-white sm:hidden print:hidden"
      >
        <div className="grid grid-cols-4 h-16">
          <Link href="/" className="flex flex-col items-center justify-center gap-1 text-xs font-medium text-[#526574]">
            <Home className="h-5 w-5" />
            <span>{t.dashboard.home}</span>
          </Link>
          <a href="#add-records" className="flex flex-col items-center justify-center gap-1 text-xs font-medium text-[#102A43]">
            <PlusCircle className="h-5 w-5" />
            <span>{t.dashboard.addRecords}</span>
          </a>
          <Link href="/app/history" className="flex flex-col items-center justify-center gap-1 text-xs font-medium text-[#526574]">
            <History className="h-5 w-5" />
            <span>{t.dashboard.history}</span>
          </Link>
          <Link href="/help" className="flex flex-col items-center justify-center gap-1 text-xs font-medium text-[#526574]">
            <HelpCircle className="h-5 w-5" />
            <span>{t.dashboard.help}</span>
          </Link>
        </div>
      </nav>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
