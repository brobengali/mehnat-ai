"use client";

import React from "react";
import { Download, FileCheck2, Volume2, Square, Edit3 } from "lucide-react";
import type { AuditCase } from "@/types/audit";
import { useLanguage } from "@/components/LanguageProvider";

function formatInr(val: number): string {
  const abs = Math.abs(val);
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(abs);
  return val < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

interface Props {
  auditCase: AuditCase;
  isListening: boolean;
  onListen: () => void;
  onEditCalculation: () => void;
}

export function WageStatementCard({
  auditCase,
  isListening,
  onListen,
  onEditCalculation,
}: Props) {
  const { t } = useLanguage();
  const { ledger } = auditCase;
  const isFinalized = ledger.status === "finalized";
  const statusLabel = auditCase.is_demo
    ? isFinalized
      ? "Sample • Worker-confirmed"
      : "Sample • Estimated"
    : isFinalized
      ? "Worker-confirmed"
      : "Estimated (pending confirmation)";

  const generatedDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  function handleDownloadPdf() {
    if (typeof window === "undefined") return;
    const prevTitle = document.title;
    const slug = auditCase.period_label.replace(/[^A-Za-z0-9]+/g, "_");
    document.title = `Mehnat_AI_Wage_Statement_${slug}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }

  return (
    <section
      id="wage-statement"
      className="rounded-2xl border border-[#DFE5E8] bg-white p-5 sm:p-8 space-y-6 print:border-0 print:shadow-none"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-dashed border-[#DFE5E8] pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#526574]">
            <FileCheck2 className="h-4 w-4 text-[#087A55]" />
            {t.dashboard.statementTitle}
          </div>
          <h2 className="mt-1 text-2xl font-extrabold text-[#102A43]">
            {auditCase.worker_name} — {auditCase.period_label}
          </h2>
          <p className="text-sm text-[#526574]">
            Contractor: {auditCase.contractor_name} • Location: {auditCase.work_location || "Site"} • Generated {generatedDate}
          </p>
        </div>

        <span
          className={`self-start rounded-full px-3 py-1 text-xs font-bold ${
            isFinalized
              ? "bg-[#E8F7EF] text-[#087A55]"
              : "bg-[#F59E32]/20 text-[#A84B08]"
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {/* Receipt Breakdown */}
      <div className="space-y-2.5 text-base tabular-nums">
        <div className="flex justify-between py-1.5 border-b border-[#DFE5E8]/60">
          <span className="text-[#526574]">
            Working days ({Number(ledger.working_days)} × {formatInr(Number(ledger.daily_wage_inr))}/day)
          </span>
          <span className="font-semibold text-[#102A43]">
            {formatInr(Number(ledger.regular_earnings_inr))}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[#DFE5E8]/60">
          <span className="text-[#526574]">Overtime payment</span>
          <span className="font-semibold text-[#102A43]">
            + {formatInr(Number(ledger.overtime_payment_inr))}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[#DFE5E8]/60">
          <span className="font-semibold text-[#102A43]">{t.dashboard.totalEarnings}</span>
          <span dir="ltr" className="font-bold text-[#102A43]">
            {formatInr(Number(ledger.total_expected_inr))}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[#DFE5E8]/60">
          <span className="text-[#526574]">{t.dashboard.amountReceived}</span>
          <span dir="ltr" className="font-semibold text-[#087A55]">
            − {formatInr(Number(ledger.payment_received_inr))}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[#DFE5E8]/60">
          <span className="text-[#526574]">{t.dashboard.advanceDeducted}</span>
          <span dir="ltr" className="font-semibold text-[#102A43]">
            − {formatInr(Number(ledger.confirmed_advance_inr))}
          </span>
        </div>
        <div className="flex justify-between pt-3 items-baseline">
          <span className="text-lg font-extrabold text-[#102A43]">
            {t.dashboard.remainingBalance}
          </span>
          <span dir="ltr" className="text-3xl font-extrabold text-[#A84B08]">
            {ledger.outstanding_amount_inr === null
              ? "—"
              : formatInr(Number(ledger.outstanding_amount_inr))}
          </span>
        </div>
      </div>

      {/* Formula & Uncertainties */}
      <div className="rounded-xl bg-[#FAF8F3] border border-[#DFE5E8] p-4 text-xs text-[#526574] space-y-1.5">
        <p className="tabular-nums">
          <strong className="text-[#102A43]">Formula:</strong> ({Number(ledger.working_days)} ×{" "}
          {formatInr(Number(ledger.daily_wage_inr))}) + {formatInr(Number(ledger.overtime_payment_inr))} −{" "}
          {formatInr(Number(ledger.payment_received_inr))} − {formatInr(Number(ledger.confirmed_advance_inr))} ={" "}
          {formatInr(Number(ledger.outstanding_amount_inr))}
        </p>
        <p>
          <strong className="text-[#102A43]">Supporting records:</strong> {auditCase.evidence_items.length}{" "}
          evidence item(s) attached.
          {ledger.unresolved_contradictions_count > 0 && (
            <span className="text-[#A84B08] font-semibold">
              {" "}• {ledger.unresolved_contradictions_count} attendance conflict still pending confirmation.
            </span>
          )}
          {auditCase.unknown_fields && auditCase.unknown_fields.length > 0 && (
            <span>
              {" "}• Unspecified items: {auditCase.unknown_fields.join(", ")}.
            </span>
          )}
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 print:hidden">
        <button
          type="button"
          onClick={onListen}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#102A43] px-5 text-sm font-bold text-white hover:bg-[#081F33] cursor-pointer"
        >
          {isListening ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          {isListening ? t.dashboard.stopBtn : t.dashboard.listenStatement}
        </button>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-5 text-sm font-bold text-[#102A43] hover:bg-white cursor-pointer"
        >
          <Download className="h-4 w-4" />
          {t.dashboard.downloadPdf}
        </button>

        <button
          type="button"
          onClick={onEditCalculation}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#526574] hover:text-[#102A43] cursor-pointer"
        >
          <Edit3 className="h-4 w-4" />
          {t.dashboard.editRecords}
        </button>
      </div>
    </section>
  );
}
