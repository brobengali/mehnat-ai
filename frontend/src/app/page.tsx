"use client";

import { useEffect, useState } from "react";
import type {
  AuditCase,
  EvidenceSourceType,
  LanguageCode,
  LedgerLineItem,
} from "@/types/audit";
import {
  fetchDemoCase,
  resetDemoCase,
  resolveContradiction,
  submitTextEvidence,
} from "@/lib/api";
import { ContradictionResolver } from "@/components/ContradictionResolver";
import { EvidencePanel } from "@/components/EvidencePanel";
import { SpokenExplanationCard } from "@/components/SpokenExplanationCard";
import { WageLedgerTable } from "@/components/WageLedgerTable";
import {
  IndianRupee,
  Languages,
  RefreshCw,
  Scale,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

function formatINR(value: number | string): string {
  const num = Number(value);
  if (Number.isNaN(num)) return `₹${value}`;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export default function HomePage() {
  const [auditCase, setAuditCase] = useState<AuditCase | null>(null);
  const [selectedLanguage, setSelectedLanguage] =
    useState<LanguageCode>("hi-IN");
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(
    "outstanding_amount"
  );
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCase();
  }, []);

  async function loadCase() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDemoCase();
      setAuditCase(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Mehnat AI backend at http://localhost:8000"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    setActionLoading(true);
    setError(null);
    try {
      const data = await resetDemoCase();
      setAuditCase(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleResolve(
    contradictionId: string,
    confirmedValue: number,
    note: string
  ) {
    if (!auditCase) return;
    setActionLoading(true);
    setError(null);
    try {
      const updated = await resolveContradiction(
        auditCase.case_id,
        contradictionId,
        confirmedValue,
        note
      );
      setAuditCase(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resolution failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSubmitEvidence(payload: {
    source_type: EvidenceSourceType;
    title: string;
    submitted_by: string;
    language: LanguageCode;
    raw_text: string;
    audio_timestamp_or_region: string;
  }) {
    if (!auditCase) return;
    setActionLoading(true);
    setError(null);
    try {
      const updated = await submitTextEvidence(auditCase.case_id, payload);
      setAuditCase(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evidence upload failed");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  Mehnat AI
                </h1>
                {auditCase && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      auditCase.sarvam_mode === "live"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-indigo-100 text-indigo-800"
                    }`}
                  >
                    {auditCase.sarvam_mode === "live"
                      ? "Sarvam Live API"
                      : "Sarvam Demo Mode"}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Every hour worked deserves to be counted.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Languages className="h-4 w-4 text-slate-500" />
              <select
                aria-label="Worker Preferred Language"
                value={selectedLanguage}
                onChange={(e) =>
                  setSelectedLanguage(e.target.value as LanguageCode)
                }
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="hi-IN">हिन्दी (Hindi)</option>
                <option value="kn-IN">ಕನ್ನಡ (Kannada)</option>
                <option value="en-IN">English</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={actionLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadCase}
              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !auditCase ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading employment audit ledger...
          </div>
        ) : auditCase ? (
          <>
            {/* Worker & Contractor Context Bar */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        {auditCase.worker_name}
                      </h2>
                      <span className="text-xs text-slate-500">
                        ({auditCase.worker_origin} → {auditCase.work_location})
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Contractor: <strong>{auditCase.contractor_name}</strong>{" "}
                      (Kannada) • Period:{" "}
                      <strong>{auditCase.period_label}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      auditCase.ledger.status === "finalized"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {auditCase.ledger.status === "finalized"
                      ? "Audit Finalized"
                      : `${auditCase.ledger.unresolved_contradictions_count} Contradiction Pending`}
                  </span>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total Expected Payment
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 font-mono">
                    {formatINR(auditCase.ledger.total_expected_inr)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {auditCase.ledger.working_days} days ×{" "}
                    {formatINR(auditCase.ledger.daily_wage_inr)} + OT
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Payment Received (UPI)
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700 font-mono">
                    {formatINR(auditCase.ledger.payment_received_inr)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Verified across UPI screenshots
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Confirmed Advance
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-800 font-mono">
                    {formatINR(auditCase.ledger.confirmed_advance_inr)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Deducted from total payable
                  </p>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-rose-800">
                      Potential Outstanding
                    </p>
                    <IndianRupee className="h-4 w-4 text-rose-600" />
                  </div>
                  <p className="mt-1 text-2xl font-bold text-rose-700 font-mono">
                    {formatINR(auditCase.ledger.outstanding_amount_inr)}
                  </p>
                  <p className="mt-1 text-[11px] text-rose-700">
                    {auditCase.ledger.status === "finalized"
                      ? "Confirmed balance due"
                      : "Provisional until clarified"}
                  </p>
                </div>
              </div>
            </section>

            {/* Contradiction Detection & Clarification */}
            <ContradictionResolver
              caseId={auditCase.case_id}
              contradictions={auditCase.contradictions}
              selectedLanguage={selectedLanguage}
              onResolve={handleResolve}
              loading={actionLoading}
            />

            {/* Sarvam AI Stack Strip */}
            <section className="rounded-2xl border border-indigo-100 bg-white px-5 py-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-900">
                  Powered by 6 Sarvam AI Products
                </span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 border border-indigo-100">
                    Saaras v2 (STT)
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 border border-indigo-100">
                    Bulbul v2 (TTS)
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 border border-indigo-100">
                    Mayura / Translate
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 border border-indigo-100">
                    Sarvam 105B (Reasoning)
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 border border-indigo-100">
                    Sarvam Prism (Triage)
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 border border-indigo-100">
                    Document AI (Vision)
                  </span>
                </div>
              </div>
            </section>

            {/* Main 2-column Audit Workspace */}
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 space-y-6">
                <WageLedgerTable
                  lineItems={auditCase.ledger.line_items}
                  facts={auditCase.facts}
                  selectedFieldKey={selectedFieldKey}
                  onSelectLineItem={(item: LedgerLineItem) =>
                    setSelectedFieldKey(item.field_key)
                  }
                />

                <SpokenExplanationCard
                  auditCase={auditCase}
                  selectedLanguage={selectedLanguage}
                />
              </div>

              <div className="lg:col-span-5">
                <EvidencePanel
                  evidenceItems={auditCase.evidence_items}
                  onSubmitEvidence={handleSubmitEvidence}
                  loading={actionLoading}
                />
              </div>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
