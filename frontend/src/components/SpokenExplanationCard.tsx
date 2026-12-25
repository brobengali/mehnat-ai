"use client";

import { useState } from "react";
import type {
  AuditCase,
  LanguageCode,
  ReminderResponse,
} from "@/types/audit";
import { fetchExplanation, fetchReminder } from "@/lib/api";
import { Check, Copy, Send, Volume2 } from "lucide-react";

interface Props {
  auditCase: AuditCase;
  selectedLanguage: LanguageCode;
}

export function SpokenExplanationCard({ auditCase, selectedLanguage }: Props) {
  const [speaking, setSpeaking] = useState(false);
  const [ttsNote, setTtsNote] = useState<string | null>(null);
  const [reminder, setReminder] = useState<ReminderResponse | null>(null);
  const [loadingReminder, setLoadingReminder] = useState(false);
  const [copied, setCopied] = useState(false);

  const explanationText =
    selectedLanguage === "hi-IN"
      ? auditCase.explanation_text_hi
      : selectedLanguage === "kn-IN"
        ? auditCase.explanation_text_kn
        : auditCase.explanation_text_en;

  async function handleSpeak() {
    setSpeaking(true);
    setTtsNote(null);
    try {
      const resp = await fetchExplanation(auditCase.case_id, selectedLanguage);
      if (resp.audio_base64) {
        const audio = new Audio(
          `data:${resp.audio_mime_type};base64,${resp.audio_base64}`
        );
        audio.onended = () => setSpeaking(false);
        await audio.play();
        setTtsNote("Played via Sarvam Bulbul TTS");
        return;
      }

      // Demo mode fallback using browser Web Speech API
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(resp.text);
        utter.lang = selectedLanguage;
        utter.rate = 0.95;
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
        setTtsNote("Demo audio via browser speech synthesis (Bulbul hook ready)");
      } else {
        setSpeaking(false);
        setTtsNote("Audio playback unavailable in this browser");
      }
    } catch {
      setSpeaking(false);
      setTtsNote("Could not generate audio explanation");
    }
  }

  async function handleLoadReminder() {
    setLoadingReminder(true);
    try {
      const data = await fetchReminder(auditCase.case_id);
      setReminder(data);
    } finally {
      setLoadingReminder(false);
    }
  }

  async function handleCopy(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Spoken Worker Explanation (Sarvam Bulbul)
          </h2>
          <p className="text-xs text-slate-500">
            Clear summary in the worker&apos;s preferred language
          </p>
        </div>
        <button
          type="button"
          onClick={handleSpeak}
          disabled={speaking}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer transition"
        >
          <Volume2 className="h-4 w-4" />
          {speaking ? "Speaking..." : "Play Voice Explanation"}
        </button>
      </div>

      <blockquote className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm font-medium text-indigo-950 leading-relaxed">
        &ldquo;{explanationText}&rdquo;
      </blockquote>

      {ttsNote && <p className="text-[11px] text-slate-500">{ttsNote}</p>}

      <div className="border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Contractor Payment Reminder
            </h3>
            <p className="text-xs text-slate-500">
              Auto-translated to {auditCase.contractor_name}&apos;s language (Kannada)
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadReminder}
            disabled={loadingReminder}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {loadingReminder ? "Drafting..." : "Draft WhatsApp Reminder"}
          </button>
        </div>

        {reminder && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">
                Kannada Message (for {reminder.contractor_name})
              </span>
              <button
                type="button"
                onClick={() => handleCopy(reminder.message_contractor_lang)}
                className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <p className="rounded-lg bg-white p-2.5 text-slate-800 border border-slate-200">
              {reminder.message_contractor_lang}
            </p>
            <p className="text-slate-500">
              <strong className="text-slate-600">English:</strong>{" "}
              {reminder.message_english}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
