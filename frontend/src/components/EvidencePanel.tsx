"use client";

import { useState } from "react";
import type {
  EvidenceItem,
  EvidenceSourceType,
  LanguageCode,
} from "@/types/audit";
import {
  FileText,
  Mic,
  Plus,
  ReceiptIndianRupee,
  ScrollText,
} from "lucide-react";
import { LanguageBadge } from "./StatusBadge";

interface Props {
  evidenceItems: EvidenceItem[];
  onSubmitEvidence: (payload: {
    source_type: EvidenceSourceType;
    title: string;
    submitted_by: string;
    language: LanguageCode;
    raw_text: string;
    audio_timestamp_or_region: string;
  }) => Promise<void>;
  loading: boolean;
}

const SOURCE_ICON: Record<EvidenceSourceType, typeof Mic> = {
  contractor_voice: Mic,
  worker_voice: Mic,
  attendance_register: ScrollText,
  payment_screenshot: ReceiptIndianRupee,
  salary_agreement: FileText,
};

export function EvidencePanel({
  evidenceItems,
  onSubmitEvidence,
  loading,
}: Props) {
  const [showForm, setShowForm] = useState(false);
  const [sourceType, setSourceType] =
    useState<EvidenceSourceType>("payment_screenshot");
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [title, setTitle] = useState("UPI Payment #4 (PhonePe)");
  const [rawText, setRawText] = useState(
    "Paid to Ramesh Kumar UPI ₹1,500 Ref 433998112"
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !rawText.trim()) return;
    await onSubmitEvidence({
      source_type: sourceType,
      title,
      submitted_by:
        sourceType === "contractor_voice" ? "Mahesh Gowda" : "Ramesh Kumar",
      language,
      raw_text: rawText,
      audio_timestamp_or_region:
        sourceType.includes("voice") ? "Audio 00:00 - 00:12" : "OCR Region",
    });
    setShowForm(false);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Submitted Evidence ({evidenceItems.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Voice notes (Saaras), handwritten registers, &amp; UPI screenshots
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Evidence
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border-b border-slate-200 bg-slate-50 p-4 space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Evidence Type
              </label>
              <select
                value={sourceType}
                onChange={(e) =>
                  setSourceType(e.target.value as EvidenceSourceType)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="payment_screenshot">
                  UPI Payment Screenshot (OCR)
                </option>
                <option value="contractor_voice">
                  Contractor Voice Note (WhatsApp)
                </option>
                <option value="worker_voice">Worker Voice Recording</option>
                <option value="attendance_register">
                  Attendance Register Photo
                </option>
                <option value="salary_agreement">Salary Agreement</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Source Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="en-IN">English</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
                <option value="kn-IN">Kannada (ಕನ್ನಡ)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Transcript / OCR Text (simulates Saaras STT or Document OCR)
            </label>
            <textarea
              rows={2}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="e.g., Paid to Ramesh Kumar UPI ₹1,500 or 26 days worked"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Processing..." : "Extract & Reconcile"}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
        {evidenceItems.map((ev) => {
          const Icon = SOURCE_ICON[ev.source_type] || FileText;
          return (
            <div key={ev.id} className="p-4 hover:bg-slate-50/70 transition">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {ev.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ev.submitted_by} • {ev.timestamp_label}
                      {ev.media_duration_or_size
                        ? ` • ${ev.media_duration_or_size}`
                        : ""}
                    </p>
                  </div>
                </div>
                <LanguageBadge language={ev.language} />
              </div>

              <p className="mt-2.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-800 border border-slate-100">
                {ev.raw_transcript_or_ocr}
              </p>
              {ev.language !== "en-IN" && (
                <p className="mt-1.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-600">
                    Sarvam Translate:
                  </span>{" "}
                  {ev.english_translation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
