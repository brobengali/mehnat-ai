"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  FileText,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import type { AuditCase, EvidenceSourceType, LanguageCode } from "@/types/audit";
import { submitDocumentEvidence } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";

interface Props {
  caseId: string;
  sessionId?: string;
  defaultLanguage: LanguageCode;
  submittedBy: string;
  onUpdated: (updated: AuditCase) => void;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_EXT = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];

export function EvidenceUploadPanel({
  caseId,
  sessionId,
  defaultLanguage,
  submittedBy,
  onUpdated,
  onToast,
}: Props) {
  const { t } = useLanguage();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<EvidenceSourceType>("attendance_register");
  const [manualNote, setManualNote] = useState("");
  const [consentChecked, setConsentChecked] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const screenshotRef = useRef<HTMLInputElement | null>(null);
  const docRef = useRef<HTMLInputElement | null>(null);

  function handleFilePick(file: File, targetType: EvidenceSourceType) {
    setError(null);
    const lower = file.name.toLowerCase();
    if (!ACCEPTED_EXT.some((ext) => lower.endsWith(ext))) {
      setError("Unsupported file type. Please choose JPG, JPEG, PNG, WEBP, or PDF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("File exceeds 10 MB limit. Please choose a smaller photo or PDF.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setSourceType(targetType);
    if (file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  }

  function clearFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setManualNote("");
    setError(null);
  }

  async function handleUpload() {
    if (!selectedFile) return;
    if (!consentChecked) {
      setError("Please confirm you consent to process this record.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("source_type", sourceType);
      fd.append("title", selectedFile.name);
      fd.append("submitted_by", submittedBy);
      fd.append("language", defaultLanguage);
      fd.append("manual_note", manualNote);

      const updated = await submitDocumentEvidence(caseId, fd, sessionId);
      onUpdated(updated);
      onToast("success", "Record uploaded and added to your case.");
      clearFile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#DFE5E8] bg-white p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="text-lg font-bold text-[#102A43]">{t.dashboard.uploadHeading}</h3>
        <p className="text-sm text-[#526574]">
          JPG, PNG, WEBP, PDF (max 10 MB)
        </p>
      </div>

      {/* Hidden Inputs */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f, "attendance_register");
        }}
      />
      <input
        ref={screenshotRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f, "payment_screenshot");
        }}
      />
      <input
        ref={docRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFilePick(f, "salary_agreement");
        }}
      />

      {/* Action Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="flex min-h-[56px] items-center gap-3 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 py-3 text-left hover:border-[#102A43]/40 cursor-pointer"
        >
          <Camera className="h-5 w-5 text-[#A84B08] shrink-0" />
          <div>
            <span className="block text-sm font-bold text-[#102A43]">{t.dashboard.takePhoto}</span>
            <span className="block text-xs text-[#526574]">Attendance register</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => screenshotRef.current?.click()}
          className="flex min-h-[56px] items-center gap-3 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 py-3 text-left hover:border-[#102A43]/40 cursor-pointer"
        >
          <ImageIcon className="h-5 w-5 text-[#087A55] shrink-0" />
          <div>
            <span className="block text-sm font-bold text-[#102A43]">{t.dashboard.uploadScreenshot}</span>
            <span className="block text-xs text-[#526574]">UPI / GPay / PhonePe</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => docRef.current?.click()}
          className="flex min-h-[56px] items-center gap-3 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-4 py-3 text-left hover:border-[#102A43]/40 cursor-pointer"
        >
          <FileText className="h-5 w-5 text-[#102A43] shrink-0" />
          <div>
            <span className="block text-sm font-bold text-[#102A43]">{t.dashboard.uploadDocument}</span>
            <span className="block text-xs text-[#526574]">Agreement / PDF</span>
          </div>
        </button>
      </div>

      {/* Desktop Drop Zone */}
      {!selectedFile && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFilePick(f, sourceType);
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center text-sm transition-colors ${
            dragActive
              ? "border-[#F59E32] bg-[#FAF8F3]"
              : "border-[#DFE5E8] bg-[#FAF8F3]/60 text-[#526574]"
          }`}
        >
          Drag and drop a register photo, UPI screenshot, or PDF here.
        </div>
      )}

      {/* Selected File Preview + Manual Note */}
      {selectedFile && (
        <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Selected upload preview"
                  className="h-16 w-16 rounded-lg object-cover border border-[#DFE5E8]"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-[#DFE5E8] bg-white">
                  <FileText className="h-7 w-7 text-[#102A43]" />
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-[#102A43]">{selectedFile.name}</p>
                <p className="text-xs text-[#526574]">
                  {Math.max(1, Math.round(selectedFile.size / 1024))} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearFile}
              aria-label="Remove selected file"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#B42318] hover:bg-white cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#526574] mb-1">
                Document type
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as EvidenceSourceType)}
                className="min-h-[44px] w-full rounded-xl border border-[#DFE5E8] bg-white px-3 text-sm font-medium text-[#142B3C]"
              >
                <option value="attendance_register">Attendance Register</option>
                <option value="payment_screenshot">UPI Payment Screenshot</option>
                <option value="salary_agreement">Wage Agreement</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#526574] mb-1">
                Optional note (e.g. &ldquo;Paid ₹3,000 Ref 8812&rdquo; or &ldquo;26 days&rdquo;)
              </label>
              <input
                type="text"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="Helps if handwriting is unclear"
                className="min-h-[44px] w-full rounded-xl border border-[#DFE5E8] bg-white px-3 text-sm text-[#142B3C]"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#526574] cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#102A43]"
            />
            <span>
              I consent to Mehnat AI processing this uploaded record to extract
              attendance or payment details. Nothing is sent to my contractor.
            </span>
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={handleUpload}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#102A43] px-5 text-sm font-bold text-white hover:bg-[#081F33] disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading &amp; processing…
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload &amp; extract
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#B42318]/30 bg-[#FEF2F2] p-3.5 flex items-center justify-between gap-3 text-sm text-[#B42318]">
          <span>{error}</span>
          {selectedFile && (
            <button
              type="button"
              onClick={handleUpload}
              className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
