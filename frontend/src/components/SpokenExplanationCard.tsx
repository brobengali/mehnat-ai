"use client";

import { useEffect, useRef, useState } from "react";
import {
  LANGUAGE_OPTIONS,
  type AuditCase,
  type LanguageCode,
  type ReminderResponse,
} from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import { fetchExplanation, fetchReminder } from "@/lib/api";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  MessageSquare,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";

interface Props {
  auditCase: AuditCase;
  selectedLanguage: LanguageCode;
  onSummaryPlayed: () => void;
  copy: UIStrings;
}

export function SpokenExplanationCard({
  auditCase,
  selectedLanguage,
  onSummaryPlayed,
  copy,
}: Props) {
  const [audioState, setAudioState] = useState<
    "idle" | "loading" | "playing" | "error"
  >("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [reminder, setReminder] = useState<ReminderResponse | null>(null);
  const [editedMessage, setEditedMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [loadingReminder, setLoadingReminder] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [whatsappConfirmOpen, setWhatsappConfirmOpen] = useState(false);
  const [sarvamOpen, setSarvamOpen] = useState(false);

  // Clear stale reminder draft when case resets or outstanding amount changes
  useEffect(() => {
    setReminder(null);
    setEditedMessage("");
    setIsEditing(false);
    setReminderError(null);
  }, [auditCase.case_id, auditCase.ledger.outstanding_amount_inr, auditCase.ledger.status]);

  const baseText =
    selectedLanguage === "hi-IN"
      ? auditCase.explanation_text_hi
      : selectedLanguage === "kn-IN"
        ? auditCase.explanation_text_kn
        : auditCase.explanation_text_en;

  const [syncedText, setSyncedText] = useState<string>(baseText);

  useEffect(() => {
    stopAudio();
    if (
      selectedLanguage === "hi-IN" ||
      selectedLanguage === "kn-IN" ||
      selectedLanguage === "en-IN"
    ) {
      setSyncedText(baseText);
      return;
    }

    let cancelled = false;
    setSyncedText(baseText);
    fetchExplanation(auditCase.case_id, selectedLanguage)
      .then((resp) => {
        if (!cancelled && resp?.text) {
          setSyncedText(resp.text);
        }
      })
      .catch(() => {
        if (!cancelled) setSyncedText(baseText);
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedLanguage,
    auditCase.case_id,
    auditCase.ledger.outstanding_amount_inr,
    auditCase.ledger.status,
    baseText,
  ]);

  const explanationText = syncedText;
  const selectedLangMeta = LANGUAGE_OPTIONS.find(
    (opt) => opt.code === selectedLanguage
  );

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

  async function handleListen() {
    if (audioState === "playing") {
      stopAudio();
      return;
    }
    setAudioState("loading");
    try {
      const resp = await fetchExplanation(auditCase.case_id, selectedLanguage);
      if (resp.audio_base64) {
        const audio = new Audio(
          `data:${resp.audio_mime_type};base64,${resp.audio_base64}`
        );
        audioRef.current = audio;
        audio.onended = () => setAudioState("idle");
        audio.onerror = () => setAudioState("error");
        await audio.play();
        setAudioState("playing");
        onSummaryPlayed();
        return;
      }

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(resp.text);
        utter.lang = selectedLanguage;
        utter.rate = 0.95;
        utter.onend = () => setAudioState("idle");
        utter.onerror = () => setAudioState("error");
        window.speechSynthesis.speak(utter);
        setAudioState("playing");
        onSummaryPlayed();
      } else {
        setAudioState("error");
      }
    } catch {
      setAudioState("error");
    }
  }

  async function handleLoadReminder() {
    setLoadingReminder(true);
    setReminderError(null);
    try {
      const data = await fetchReminder(auditCase.case_id);
      setReminder(data);
      setEditedMessage(data.message_contractor_lang);
      setIsEditing(false);
    } catch {
      setReminderError("Could not draft reminder. Please try again.");
    } finally {
      setLoadingReminder(false);
    }
  }

  async function handleCopy() {
    if (!editedMessage) return;
    await navigator.clipboard.writeText(editedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleOpenWhatsApp() {
    setWhatsappConfirmOpen(false);
    const encoded = encodeURIComponent(editedMessage);
    window.open(`https://wa.me/?text=${encoded}`, "_blank", "noopener,noreferrer");
  }

  const sarvamProducts = [
    {
      name: "Saaras",
      desc: "Converts Kannada and Hindi voice notes from contractors and workers into accurate text.",
    },
    {
      name: "Bulbul",
      desc: "Reads the final wage summary aloud in the worker's preferred Indian language.",
    },
    {
      name: "Mayura",
      desc: "Translates records between Kannada, Hindi, and English so nothing is lost in translation.",
    },
    {
      name: "Sarvam 105B",
      desc: "Extracts working days, wage rates, advances, and overtime from messy notes.",
    },
    {
      name: "Sarvam Prism",
      desc: "Scores conflicting attendance claims with calibrated probabilities for human review.",
    },
    {
      name: "Document AI",
      desc: "Parses handwritten attendance registers and payment screenshots into structured records.",
    },
  ];

  return (
    <div id="summary" className="space-y-6">
      {/* Voice-First Summary Card */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#101828]">
              {copy.voice.heading}
            </h2>
            <p className="text-xs text-[#475467] mt-0.5">
              {selectedLangMeta
                ? `${selectedLangMeta.nativeLabel} (${selectedLangMeta.label})`
                : "English"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleListen}
              disabled={audioState === "loading"}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-colors cursor-pointer ${
                audioState === "playing"
                  ? "bg-[#B91C1C] hover:bg-[#991B1B]"
                  : "bg-[#1D4ED8] hover:bg-[#0F2454]"
              } disabled:opacity-60`}
            >
              {audioState === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {copy.voice.loadingBtn}
                </>
              ) : audioState === "playing" ? (
                <>
                  <Square className="h-4 w-4" />
                  {copy.voice.stopBtn}
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" />
                  {copy.voice.listenBtn}
                </>
              )}
            </button>

            {audioState === "error" && (
              <button
                type="button"
                onClick={handleListen}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#101828] hover:bg-[#F5F7FB] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.voice.retryBtn}
              </button>
            )}
          </div>
        </div>

        {audioState === "playing" && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <span className="h-2 w-2 rounded-full bg-[#1D4ED8] animate-pulse" />
            <span>{copy.voice.playingStatus}</span>
          </div>
        )}

        {audioState === "error" && (
          <p className="rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/5 px-3.5 py-2.5 text-xs text-[#B91C1C]">
            {copy.voice.errorMsg}
          </p>
        )}

        <blockquote className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-4 text-sm font-medium text-[#101828] leading-relaxed">
          &ldquo;{explanationText}&rdquo;
        </blockquote>
      </section>

      {/* WhatsApp-Style Contractor Reminder Card */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#101828]">
              {copy.reminder.heading}
            </h2>
            <p className="text-xs text-[#475467] mt-0.5">
              {copy.reminder.subheading}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadReminder}
            disabled={loadingReminder}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] px-4 text-xs font-semibold text-[#0F2454] hover:bg-[#E2E8F0]/60 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <MessageSquare className="h-4 w-4 text-[#047857]" />
            {loadingReminder ? "Drafting..." : copy.reminder.draftBtn}
          </button>
        </div>

        {reminderError && (
          <p className="text-xs text-[#B91C1C]">{reminderError}</p>
        )}

        {reminder && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FB] overflow-hidden">
            {/* WhatsApp-style Header */}
            <div className="flex items-center justify-between bg-[#0F2454] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-xs font-bold">
                  {reminder.contractor_name.charAt(0)}
                </span>
                <div>
                  <p className="text-xs font-bold">{reminder.contractor_name}</p>
                  <p className="text-[11px] text-white/75">WhatsApp Preview</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {isEditing ? copy.reminder.saveEditBtn : copy.reminder.editBtn}
              </button>
            </div>

            {/* Message Bubble */}
            <div className="p-4 space-y-3">
              {isEditing ? (
                <textarea
                  rows={4}
                  value={editedMessage}
                  onChange={(e) => setEditedMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#1D4ED8] bg-white p-3 text-sm text-[#101828] focus:outline-none"
                />
              ) : (
                <div className="rounded-xl rounded-tl-none border border-[#E2E8F0] bg-white p-3.5 text-sm text-[#101828] shadow-2xs">
                  {editedMessage}
                </div>
              )}

              <div className="rounded-xl border border-[#E2E8F0] bg-white/70 p-3 text-xs text-[#475467]">
                <span className="font-semibold text-[#101828]">
                  {copy.reminder.englishTranslation}:
                </span>{" "}
                {reminder.message_english}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#101828] hover:bg-slate-50 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#047857]" />
                      {copy.reminder.copiedBtn}
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      {copy.reminder.copyBtn}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setWhatsappConfirmOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-white hover:bg-[#065F46] cursor-pointer"
                >
                  <ExternalLink className="h-4 w-4" />
                  {copy.reminder.openWhatsappBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Compact Powered by Sarvam AI Expandable Section */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setSarvamOpen((v) => !v)}
          aria-expanded={sarvamOpen}
          className="flex min-h-[52px] w-full items-center justify-between px-5 py-3.5 text-left hover:bg-[#F5F7FB] transition-colors cursor-pointer"
        >
          <span className="text-xs font-semibold text-[#475467]">
            Powered by <strong className="text-[#0F2454]">Sarvam AI</strong>{" "}
            (Saaras, Bulbul, Mayura, Sarvam 105B, Prism &amp; Document AI)
          </span>
          {sarvamOpen ? (
            <ChevronUp className="h-4 w-4 text-[#475467] shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#475467] shrink-0" />
          )}
        </button>

        {sarvamOpen && (
          <div className="grid gap-3 border-t border-[#E2E8F0] bg-[#F5F7FB] p-5 sm:grid-cols-2 lg:grid-cols-3">
            {sarvamProducts.map((p) => (
              <div
                key={p.name}
                className="rounded-xl border border-[#E2E8F0] bg-white p-3.5"
              >
                <p className="text-xs font-bold text-[#0F2454]">{p.name}</p>
                <p className="mt-1 text-xs text-[#475467]">{p.desc}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* WhatsApp Confirmation Modal */}
      {whatsappConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whatsapp-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2454]/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3
              id="whatsapp-dialog-title"
              className="text-base font-bold text-[#101828]"
            >
              {copy.reminder.whatsappConfirmTitle}
            </h3>
            <p className="mt-2 text-sm text-[#475467]">
              {copy.reminder.whatsappConfirmBody}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWhatsappConfirmOpen(false)}
                className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={handleOpenWhatsApp}
                className="min-h-[44px] rounded-xl bg-[#047857] px-4 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
              >
                {copy.reminder.proceedWhatsapp}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
