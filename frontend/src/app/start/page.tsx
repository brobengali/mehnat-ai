"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  Mic,
  PenLine,
  Square,
  Volume2,
} from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { useLanguage } from "@/components/LanguageProvider";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/types/audit";
import { createPersonalCase, submitDocumentEvidence } from "@/lib/api";
import { formatTemplate } from "@/components/ui/LocalizedText";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

type InputMode = "voice" | "manual" | "upload";

const QUESTION_META = [
  { key: "worker_name", tKey: "qWorkerName", placeholder: "e.g. Suresh Yadav", required: true, type: "text" },
  { key: "work_type", tKey: "qWorkType", placeholder: "e.g. Masonry, Painting, Electrical", required: false, type: "text" },
  { key: "work_location", tKey: "qWorkLocation", placeholder: "e.g. Whitefield, Bengaluru", required: false, type: "text" },
  { key: "period_label", tKey: "qPeriod", placeholder: "e.g. December 2026", required: true, type: "text" },
  { key: "contractor_name", tKey: "qContractorName", placeholder: "e.g. Mahesh ji", required: false, type: "text" },
  { key: "daily_wage", tKey: "qDailyWage", placeholder: "e.g. 850", required: false, type: "number" },
  { key: "working_days", tKey: "qWorkingDays", placeholder: "e.g. 26", required: false, type: "number" },
  { key: "overtime_payment", tKey: "qOvertime", placeholder: "e.g. 2400", required: false, type: "number" },
  { key: "payment_received", tKey: "qPaymentReceived", placeholder: "e.g. 18000", required: false, type: "number" },
  { key: "confirmed_advance", tKey: "qAdvance", placeholder: "e.g. 2000", required: false, type: "number" },
] as const;

export default function StartOnboardingPage() {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const [screen, setScreen] = useState<1 | 2 | 3 | 4 | "voice_flow" | "upload_flow">(1);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({
    period_label: "December 2026",
  });
  const [unknownFields, setUnknownFields] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice onboarding state
  const [recording, setRecording] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [missingAfterVoice, setMissingAfterVoice] = useState<string[]>([]);
  const [clarifications, setClarifications] = useState<Array<{ field: string; question: string }>>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Document-first upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadWorkerName, setUploadWorkerName] = useState("");
  const [uploadPeriod, setUploadPeriod] = useState("December 2026");
  const [uploadNote, setUploadNote] = useState("");

  function speakLangName(code: LanguageCode, nativeLabel: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(nativeLabel);
    u.lang = code;
    window.speechSynthesis.speak(u);
  }

  function handleSelectMethod(mode: InputMode) {
    setError(null);
    if (mode === "voice") {
      setScreen("voice_flow");
    } else if (mode === "upload") {
      setScreen("upload_flow");
    } else {
      setScreen(3);
    }
  }

  async function toggleVoiceRecord() {
    setError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        await runVoiceExtraction(blob);
      };
      rec.start(250);
      setRecording(true);
    } catch {
      setError("Microphone permission denied. You can type your work summary below or switch to manual entry.");
    }
  }

  async function runVoiceExtraction(blob?: Blob) {
    setExtracting(true);
    setError(null);
    try {
      const fd = new FormData();
      if (blob) fd.append("file", blob, "onboarding.webm");
      if (voiceText.trim()) fd.append("text", voiceText.trim());
      fd.append("language", language);

      const res = await fetch(`${API_BASE}/api/onboarding/voice-extract`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Could not extract details from voice.");
      }
      const data = await res.json();
      if (data.transcript) setVoiceText(data.transcript);
      const ex = data.extracted || {};
      setAnswers((prev) => ({
        ...prev,
        worker_name: ex.worker_name ?? prev.worker_name ?? "",
        work_location: ex.workplace ?? prev.work_location ?? "",
        work_type: ex.occupation ?? prev.work_type ?? "",
        period_label: ex.month ? `${ex.month} 2026` : prev.period_label,
        working_days: ex.working_days != null ? String(ex.working_days) : prev.working_days ?? "",
        daily_wage: ex.daily_wage != null ? String(ex.daily_wage) : prev.daily_wage ?? "",
        payment_received: ex.payment_received != null ? String(ex.payment_received) : prev.payment_received ?? "",
        confirmed_advance: ex.advance_received != null ? String(ex.advance_received) : prev.confirmed_advance ?? "",
        overtime_payment: ex.overtime_payment != null ? String(ex.overtime_payment) : prev.overtime_payment ?? "",
      }));
      setMissingAfterVoice(data.missing_fields || []);
      setClarifications(data.clarification_prompts || []);
      setScreen(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice extraction failed.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleDocumentFirstCreate() {
    if (!uploadFile) {
      setError(t.onboarding.selectFileError);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await createPersonalCase({
        worker_name: uploadWorkerName.trim() || "Worker",
        worker_language: language,
        period_label: uploadPeriod.trim() || "December 2026",
      });
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("source_type", "attendance_register");
      fd.append("title", uploadFile.name);
      fd.append("submitted_by", uploadWorkerName.trim() || "Worker");
      fd.append("language", language);
      fd.append("manual_note", uploadNote);
      await submitDocumentEvidence(created.case_id, fd);
      router.push(`/app/case/${created.case_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. You can still enter details manually.");
      setSubmitting(false);
    }
  }

  const currentQ = QUESTION_META[qIdx];

  function handleAnswerNext(markUnknown = false) {
    setError(null);
    const key = currentQ.key;
    if (markUnknown) {
      setUnknownFields((prev) => (prev.includes(key) ? prev : [...prev, key]));
      setAnswers((prev) => ({ ...prev, [key]: "" }));
    } else {
      if (currentQ.required && !(answers[key] || "").trim()) {
        setError(t.onboarding.requiredError);
        return;
      }
      setUnknownFields((prev) => prev.filter((k) => k !== key));
    }

    if (qIdx < QUESTION_META.length - 1) {
      setQIdx((i) => i + 1);
    } else {
      setScreen(4);
    }
  }

  async function handleCreateCase() {
    setSubmitting(true);
    setError(null);
    try {
      const numOrNull = (k: string) => {
        if (unknownFields.includes(k)) return null;
        const v = (answers[k] || "").trim();
        if (!v) return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };

      const created = await createPersonalCase({
        worker_name: (answers.worker_name || "Worker").trim(),
        work_type: (answers.work_type || "Construction").trim(),
        work_location: (answers.work_location || "").trim(),
        worker_language: language,
        contractor_name: (answers.contractor_name || "Contractor").trim(),
        contractor_language: "kn-IN",
        period_label: (answers.period_label || "December 2026").trim(),
        daily_wage: numOrNull("daily_wage"),
        working_days: numOrNull("working_days"),
        overtime_payment: numOrNull("overtime_payment"),
        payment_received: numOrNull("payment_received"),
        confirmed_advance: numOrNull("confirmed_advance"),
        unknown_fields: unknownFields,
      });

      router.push(`/app/case/${created.case_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create wage case.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#526574]">
          <span>{t.onboarding.stepOf}</span>
          <Link href="/app/history" className="text-[#102A43] underline">
            {t.onboarding.viewSaved}
          </Link>
        </div>

        {/* Screen 1: Select Language */}
        {screen === 1 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                {t.onboarding.chooseLanguage}
              </h1>
              <p className="mt-1 text-base text-[#526574]">
                {t.onboarding.chooseLanguageSub}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <div
                    key={opt.code}
                    className={`flex items-center justify-between rounded-xl border p-3.5 transition-colors ${
                      active
                        ? "border-[#102A43] bg-[#FAF8F3] ring-2 ring-[#102A43]"
                        : "border-[#DFE5E8] bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLanguage(opt.code)}
                      className="flex-1 text-left cursor-pointer min-h-[40px]"
                    >
                      <span className="block text-base font-bold text-[#102A43]">
                        {opt.nativeLabel}
                      </span>
                      <span className="block text-xs text-[#526574]">{opt.label}</span>
                    </button>
                    {opt.ttsSupported && (
                      <button
                        type="button"
                        onClick={() => speakLangName(opt.code, opt.nativeLabel)}
                        aria-label={`Hear ${opt.label}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#DFE5E8] bg-[#FAF8F3] text-[#102A43] cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setScreen(2)}
              className="w-full min-h-[52px] rounded-xl bg-[#F59E32] text-base font-bold text-[#081F33] hover:bg-[#e58e22] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.onboarding.continueBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Screen 2: Input Method (Opens dedicated workflows!) */}
        {screen === 2 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                {t.onboarding.chooseMethod}
              </h1>
              <p className="mt-1 text-base text-[#526574]">
                {t.onboarding.chooseMethodSub}
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleSelectMethod("voice")}
                className="w-full flex items-center gap-4 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 text-left hover:border-[#102A43] cursor-pointer"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F59E32] text-[#081F33]">
                  <Mic className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-[#102A43]">{t.onboarding.speakTitle}</p>
                  <p className="text-sm text-[#526574]">{t.onboarding.speakDesc}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMethod("upload")}
                className="w-full flex items-center gap-4 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 text-left hover:border-[#102A43] cursor-pointer"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#087A55] text-white">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-[#102A43]">{t.onboarding.uploadTitle}</p>
                  <p className="text-sm text-[#526574]">{t.onboarding.uploadDesc}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMethod("manual")}
                className="w-full flex items-center gap-4 rounded-xl border border-[#DFE5E8] bg-white p-4 text-left hover:border-[#102A43] cursor-pointer"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#102A43] text-white">
                  <PenLine className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-[#102A43]">{t.onboarding.manualTitle}</p>
                  <p className="text-sm text-[#526574]">{t.onboarding.manualDesc}</p>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setScreen(1)}
              className="min-h-[48px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 inline mr-1" /> {t.onboarding.backBtn}
            </button>
          </div>
        )}

        {/* Voice-First Dictate + 105B Workflow */}
        {screen === "voice_flow" && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                {t.onboarding.voicePrompt}
              </h1>
              <p className="mt-1 text-sm text-[#526574]">
                {t.onboarding.voiceExample}
              </p>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#DFE5E8] bg-[#FAF8F3] p-6">
              <button
                type="button"
                onClick={toggleVoiceRecord}
                aria-label={recording ? t.onboarding.listeningStop : t.onboarding.tapMic}
                className={`flex h-20 w-20 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  recording ? "bg-[#B42318] text-white animate-pulse" : "bg-[#F59E32] text-[#081F33]"
                }`}
              >
                {recording ? <Square className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
              </button>
              <p className="text-sm font-bold text-[#102A43]">
                {recording ? t.onboarding.listeningStop : t.onboarding.tapMic}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#526574] mb-1.5">
                {t.onboarding.orTypeEdit}
              </label>
              <textarea
                rows={3}
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder="Mera naam Suresh hai. Maine December mein 26 din kaam kiya, daily 850 rupaye..."
                className="w-full rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-3 text-base text-[#142B3C]"
              />
            </div>

            {error && <p className="text-sm font-semibold text-[#B42318]">{error}</p>}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setScreen(2)}
                className="min-h-[48px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                {t.onboarding.backBtn}
              </button>
              <button
                type="button"
                disabled={extracting || !voiceText.trim()}
                onClick={() => runVoiceExtraction()}
                className="flex-1 min-h-[48px] rounded-xl bg-[#102A43] px-5 text-base font-bold text-white disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {extracting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                <span>{t.onboarding.extractReviewBtn}</span>
              </button>
            </div>
          </div>
        )}

        {/* Document-First Upload Workflow */}
        {screen === "upload_flow" && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                {t.onboarding.uploadTitle}
              </h1>
              <p className="mt-1 text-sm text-[#526574]">
                {t.onboarding.uploadDirectSub}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder={t.onboarding.workerNamePlaceholder}
                value={uploadWorkerName}
                onChange={(e) => setUploadWorkerName(e.target.value)}
                className="min-h-[48px] rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-base text-[#102A43]"
              />
              <input
                type="text"
                placeholder={t.onboarding.monthPlaceholder}
                value={uploadPeriod}
                onChange={(e) => setUploadPeriod(e.target.value)}
                className="min-h-[48px] rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-base text-[#102A43]"
              />
            </div>

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-[#526574] file:mr-4 file:rounded-xl file:border-0 file:bg-[#102A43] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white"
            />

            <input
              type="text"
              placeholder={t.onboarding.optionalNotePlaceholder}
              value={uploadNote}
              onChange={(e) => setUploadNote(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-sm text-[#102A43]"
            />

            {error && <p className="text-sm font-semibold text-[#B42318]">{error}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setScreen(2)}
                className="min-h-[48px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                {t.onboarding.backBtn}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDocumentFirstCreate}
                className="flex-1 min-h-[48px] rounded-xl bg-[#087A55] px-5 text-base font-bold text-white cursor-pointer flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                <span>{t.onboarding.uploadOpenBtn}</span>
              </button>
            </div>
          </div>
        )}

        {/* Screen 3: Manual Step-by-Step */}
        {screen === 3 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-[#526574]">
              <span>
                {qIdx + 1} / {QUESTION_META.length}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
              {t.onboarding[currentQ.tKey]}
            </h1>

            <input
              type={currentQ.type}
              inputMode={currentQ.type === "number" ? "decimal" : "text"}
              value={answers[currentQ.key] ?? ""}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [currentQ.key]: e.target.value }))
              }
              placeholder={currentQ.placeholder}
              className="min-h-[56px] w-full rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 text-lg font-semibold text-[#102A43] focus:border-[#102A43] focus:outline-none"
            />

            {error && <p className="text-sm font-semibold text-[#B42318]">{error}</p>}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => (qIdx > 0 ? setQIdx((i) => i - 1) : setScreen(2))}
                className="min-h-[48px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 inline mr-1" /> {t.onboarding.backBtn}
              </button>

              <button
                type="button"
                onClick={() => handleAnswerNext(false)}
                className="flex-1 min-h-[48px] rounded-xl bg-[#102A43] px-5 text-base font-bold text-white cursor-pointer"
              >
                {t.onboarding.nextBtn} <ArrowRight className="h-4 w-4 inline ml-1" />
              </button>
            </div>

            {!currentQ.required && (
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleAnswerNext(true)}
                  className="text-sm font-semibold text-[#526574] underline cursor-pointer"
                >
                  {t.onboarding.dontKnow}
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerNext(true)}
                  className="text-sm font-semibold text-[#526574] underline cursor-pointer"
                >
                  {t.onboarding.skipForNow}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Screen 4: Review */}
        {screen === 4 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                {t.onboarding.reviewTitle}
              </h1>
              <p className="mt-1 text-sm text-[#526574]">
                {t.onboarding.reviewSub}
              </p>
              {missingAfterVoice.length > 0 && (
                <p className="mt-2 rounded-xl bg-[#F59E32]/15 px-3 py-2 text-xs font-semibold text-[#A84B08]">
                  {formatTemplate(t.onboarding.missingFromSpeech, { fields: missingAfterVoice.join(", ") })}
                </p>
              )}
              {clarifications.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {clarifications.map((cl) => {
                    const ansKey = cl.field === "advance_received" ? "confirmed_advance" : "overtime_payment";
                    return (
                      <div key={cl.field} className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-3.5 space-y-2">
                        <p className="text-sm font-bold text-[#102A43]">{cl.question}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const idx = QUESTION_META.findIndex((q) => q.key === ansKey);
                              if (idx >= 0) {
                                setQIdx(idx);
                                setScreen(3);
                              }
                            }}
                            className="rounded-lg border border-[#102A43] bg-white px-3 py-1.5 text-xs font-semibold text-[#102A43] cursor-pointer"
                          >
                            Yes, enter amount
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAnswers((p) => ({ ...p, [ansKey]: "0" }));
                              setUnknownFields((p) => p.filter((k) => k !== ansKey));
                              setClarifications((p) => p.filter((x) => x.field !== cl.field));
                            }}
                            className="rounded-lg border border-[#DFE5E8] bg-white px-3 py-1.5 text-xs font-semibold text-[#087A55] cursor-pointer"
                          >
                            No, none
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUnknownFields((p) => (p.includes(ansKey) ? p : [...p, ansKey]));
                              setClarifications((p) => p.filter((x) => x.field !== cl.field));
                            }}
                            className="rounded-lg border border-[#DFE5E8] bg-white px-3 py-1.5 text-xs font-semibold text-[#526574] cursor-pointer"
                          >
                            I am not sure
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="divide-y divide-[#DFE5E8] text-sm">
              {QUESTION_META.map((q, idx) => {
                const isUnknown = unknownFields.includes(q.key) || !(answers[q.key] || "").trim();
                return (
                  <div key={q.key} className="py-3 flex items-center justify-between gap-4">
                    <span className="text-[#526574]">{t.onboarding[q.tKey]}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setQIdx(idx);
                        setScreen(3);
                      }}
                      className="font-bold text-[#102A43] hover:text-[#A84B08] cursor-pointer"
                    >
                      {isUnknown ? t.onboarding.notSpecifiedEdit : answers[q.key]}
                    </button>
                  </div>
                );
              })}
            </div>

            {error && <p className="text-sm font-semibold text-[#B42318]">{error}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setScreen(2)}
                className="min-h-[52px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                {t.onboarding.backBtn}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCreateCase}
                className="flex-1 min-h-[52px] rounded-xl bg-[#F59E32] text-base font-bold text-[#081F33] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> {t.onboarding.creatingLedger}
                  </>
                ) : (
                  <>
                    <Check className="h-5 w-5" /> {t.onboarding.openDashboard}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
