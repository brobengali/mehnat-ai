"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Mic,
  PenLine,
  Volume2,
  Loader2,
} from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { useLanguage } from "@/components/LanguageProvider";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/types/audit";
import { createPersonalCase } from "@/lib/api";

type InputMode = "voice" | "manual" | "upload";

const QUESTIONS = [
  { key: "worker_name", label: "What is your name?", placeholder: "e.g. Suresh Yadav", required: true, type: "text" },
  { key: "work_type", label: "What work do you do?", placeholder: "e.g. Masonry, Painting, Electrical", required: false, type: "text" },
  { key: "work_location", label: "Where do you work?", placeholder: "e.g. Whitefield, Bengaluru", required: false, type: "text" },
  { key: "period_label", label: "Which month or period are you checking?", placeholder: "e.g. December 2026", required: true, type: "text" },
  { key: "contractor_name", label: "What is your contractor's name?", placeholder: "e.g. Mahesh ji", required: false, type: "text" },
  { key: "daily_wage", label: "How much daily wage (₹) were you promised?", placeholder: "e.g. 850", required: false, type: "number" },
  { key: "working_days", label: "How many days did you work?", placeholder: "e.g. 26", required: false, type: "number" },
  { key: "overtime_payment", label: "Did you earn any overtime (₹)?", placeholder: "e.g. 2400", required: false, type: "number" },
  { key: "payment_received", label: "How much have you already received (₹)?", placeholder: "e.g. 18000", required: false, type: "number" },
  { key: "confirmed_advance", label: "Did you take an advance separately (₹)?", placeholder: "e.g. 2000", required: false, type: "number" },
] as const;

export default function StartOnboardingPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const [screen, setScreen] = useState<1 | 2 | 3 | 4>(1);
  const [inputMode, setInputMode] = useState<InputMode>("manual");
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({
    period_label: "December 2026",
  });
  const [unknownFields, setUnknownFields] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function speakLangName(code: LanguageCode, nativeLabel: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(nativeLabel);
    u.lang = code;
    window.speechSynthesis.speak(u);
  }

  const currentQ = QUESTIONS[qIdx];

  function handleAnswerNext(markUnknown = false) {
    setError(null);
    const key = currentQ.key;
    if (markUnknown) {
      setUnknownFields((prev) => (prev.includes(key) ? prev : [...prev, key]));
      setAnswers((prev) => ({ ...prev, [key]: "" }));
    } else {
      if (currentQ.required && !(answers[key] || "").trim()) {
        setError("Please enter a value before continuing.");
        return;
      }
      setUnknownFields((prev) => prev.filter((k) => k !== key));
    }

    if (qIdx < QUESTIONS.length - 1) {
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

      const targetHash =
        inputMode === "voice" || inputMode === "upload" ? "#add-records" : "";
      router.push(`/app/case/${created.case_id}${targetHash}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create wage case.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Progress Header */}
        <div className="mb-8 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#526574]">
          <span>Step {screen} of 4</span>
          <Link href="/app/history" className="text-[#102A43] underline">
            View saved cases
          </Link>
        </div>

        {/* Screen 1: Select Language */}
        {screen === 1 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                Choose your language
              </h1>
              <p className="mt-1 text-base text-[#526574]">
                Select the language you are most comfortable reading and listening in.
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
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Screen 2: Input Method */}
        {screen === 2 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                How would you like to share your work details?
              </h1>
              <p className="mt-1 text-base text-[#526574]">
                You can always add voice recordings, register photos, or UPI screenshots next.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: "voice" as const,
                  icon: Mic,
                  title: "Speak about my work",
                  desc: "Record a voice message in your own language.",
                },
                {
                  id: "manual" as const,
                  icon: PenLine,
                  title: "Enter details manually",
                  desc: "Answer one simple question at a time.",
                },
                {
                  id: "upload" as const,
                  icon: FileText,
                  title: "Upload my records",
                  desc: "Start with attendance photos or UPI payment screenshots.",
                },
              ].map((m) => {
                const Icon = m.icon;
                const active = inputMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInputMode(m.id)}
                    className={`w-full flex items-center gap-4 rounded-xl border p-4 text-left cursor-pointer ${
                      active
                        ? "border-[#102A43] bg-[#FAF8F3] ring-2 ring-[#102A43]"
                        : "border-[#DFE5E8] bg-white"
                    }`}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#102A43] text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#102A43]">{m.title}</p>
                      <p className="text-sm text-[#526574]">{m.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setScreen(1)}
                className="min-h-[52px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 inline mr-1" /> Back
              </button>
              <button
                type="button"
                onClick={() => setScreen(3)}
                className="flex-1 min-h-[52px] rounded-xl bg-[#F59E32] text-base font-bold text-[#081F33] cursor-pointer"
              >
                Continue <ArrowRight className="h-4 w-4 inline ml-1" />
              </button>
            </div>
          </div>
        )}

        {/* Screen 3: One Question at a Time */}
        {screen === 3 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-[#526574]">
              <span>
                Question {qIdx + 1} of {QUESTIONS.length}
              </span>
              {!currentQ.required && <span>Optional</span>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
              {currentQ.label}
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
                <ArrowLeft className="h-4 w-4 inline mr-1" /> Back
              </button>

              <button
                type="button"
                onClick={() => handleAnswerNext(false)}
                className="flex-1 min-h-[48px] rounded-xl bg-[#102A43] px-5 text-base font-bold text-white cursor-pointer"
              >
                Next <ArrowRight className="h-4 w-4 inline ml-1" />
              </button>
            </div>

            {!currentQ.required && (
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleAnswerNext(true)}
                  className="text-sm font-semibold text-[#526574] underline cursor-pointer"
                >
                  I don&apos;t know
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerNext(true)}
                  className="text-sm font-semibold text-[#526574] underline cursor-pointer"
                >
                  Skip for now
                </button>
              </div>
            )}
          </div>
        )}

        {/* Screen 4: Review Before Creating Case */}
        {screen === 4 && (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                Review your details
              </h1>
              <p className="mt-1 text-sm text-[#526574]">
                Missing or skipped items are kept as unknown—never assumed to be zero.
              </p>
            </div>

            <div className="divide-y divide-[#DFE5E8] text-sm">
              {QUESTIONS.map((q, idx) => {
                const isUnknown = unknownFields.includes(q.key) || !(answers[q.key] || "").trim();
                return (
                  <div key={q.key} className="py-3 flex items-center justify-between gap-4">
                    <span className="text-[#526574]">{q.label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setQIdx(idx);
                        setScreen(3);
                      }}
                      className="font-bold text-[#102A43] hover:text-[#A84B08] cursor-pointer"
                    >
                      {isUnknown ? "Not specified (Edit)" : answers[q.key]}
                    </button>
                  </div>
                );
              })}
            </div>

            {error && <p className="text-sm font-semibold text-[#B42318]">{error}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setScreen(3)}
                className="min-h-[52px] rounded-xl border border-[#DFE5E8] px-5 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCreateCase}
                className="flex-1 min-h-[52px] rounded-xl bg-[#F59E32] text-base font-bold text-[#081F33] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Creating your ledger…
                  </>
                ) : (
                  <>
                    <Check className="h-5 w-5" /> Open my wage dashboard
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
