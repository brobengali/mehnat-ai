"use client";

import { useCallback, useEffect, useState } from "react";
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
  submitAudioEvidence,
  submitTextEvidence,
} from "@/lib/api";
import { getUICopy } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { WorkerOverview } from "@/components/WorkerOverview";
import { FinancialOverview } from "@/components/FinancialOverview";
import {
  AuditProgressStepper,
  WalkthroughModal,
} from "@/components/AuditProgressStepper";
import { ContradictionResolver } from "@/components/ContradictionResolver";
import { EvidencePanel } from "@/components/EvidencePanel";
import { WageLedgerTable } from "@/components/WageLedgerTable";
import { SpokenExplanationCard } from "@/components/SpokenExplanationCard";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

interface ToastState {
  type: "success" | "error";
  message: string;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-14 rounded-2xl bg-white border border-[#E2E8F0]" />
      <div className="h-36 rounded-2xl bg-white border border-[#E2E8F0]" />
      <div className="h-44 rounded-2xl bg-white border border-[#E2E8F0]" />
      <div className="h-64 rounded-2xl bg-white border border-[#E2E8F0]" />
    </div>
  );
}

export default function HomePage() {
  const [auditCase, setAuditCase] = useState<AuditCase | null>(null);
  const [selectedLanguage, setSelectedLanguage] =
    useState<LanguageCode>("hi-IN");
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [hasPlayedSummary, setHasPlayedSummary] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const copy = getUICopy(selectedLanguage);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  }, []);

  const loadCase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDemoCase();
      setAuditCase(data);
    } catch {
      setError(copy.errors.loadFailed);
    } finally {
      setLoading(false);
    }
  }, [copy.errors.loadFailed]);

  useEffect(() => {
    loadCase();
  }, [loadCase]);

  function handleNavigate(sectionId: string) {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function handleReset() {
    if (actionLoading) return;
    setActionLoading(true);
    setError(null);
    try {
      const data = await resetDemoCase();
      setAuditCase(data);
      setSelectedFieldKey(null);
      setHasPlayedSummary(false);
      showToast("success", "Demo case restored to initial records.");
    } catch {
      showToast("error", "Could not reset demo case.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleResolve(
    contradictionId: string,
    confirmedValue: number,
    note: string
  ) {
    if (!auditCase || actionLoading) return;
    setActionLoading(true);
    try {
      const updated = await resolveContradiction(
        auditCase.case_id,
        contradictionId,
        confirmedValue,
        note
      );
      setAuditCase(updated);
      showToast(
        "success",
        `Confirmed ${confirmedValue} days. Wage statement updated.`
      );
    } catch {
      showToast("error", "Could not confirm attendance. Please try again.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSubmitTextEvidence(payload: {
    source_type: EvidenceSourceType;
    title: string;
    submitted_by: string;
    language: LanguageCode;
    raw_text: string;
    audio_timestamp_or_region: string;
  }) {
    if (!auditCase || actionLoading) return;
    setActionLoading(true);
    try {
      const updated = await submitTextEvidence(auditCase.case_id, payload);
      setAuditCase(updated);
      showToast("success", "Evidence added and wage ledger updated.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSubmitAudioEvidence(formData: FormData) {
    if (!auditCase || actionLoading) return;
    setActionLoading(true);
    try {
      const updated = await submitAudioEvidence(auditCase.case_id, formData);
      setAuditCase(updated);
      showToast("success", "Audio transcribed and wage ledger updated.");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] pb-24 md:pb-12">
      <Navbar
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        sarvamMode={auditCase?.sarvam_mode || "demo"}
        onReset={handleReset}
        onOpenWalkthrough={() => setWalkthroughOpen(true)}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        copy={copy}
        busy={actionLoading}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B91C1C]/25 bg-white p-4 text-sm text-[#B91C1C] shadow-xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadCase}
              className="min-h-[40px] rounded-xl bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer"
            >
              {copy.errors.retry}
            </button>
          </div>
        )}

        {loading && !auditCase ? (
          <DashboardSkeleton />
        ) : auditCase ? (
          <>
            <AuditProgressStepper
              auditCase={auditCase}
              hasPlayedSummary={hasPlayedSummary}
              copy={copy}
            />

            <WorkerOverview auditCase={auditCase} copy={copy} />

            <FinancialOverview ledger={auditCase.ledger} copy={copy} />

            <ContradictionResolver
              caseId={auditCase.case_id}
              contradictions={auditCase.contradictions}
              ledger={auditCase.ledger}
              selectedLanguage={selectedLanguage}
              onResolve={handleResolve}
              loading={actionLoading}
              copy={copy}
            />

            <WageLedgerTable
              lineItems={auditCase.ledger.line_items}
              facts={auditCase.facts}
              selectedFieldKey={selectedFieldKey}
              onSelectLineItem={(item: LedgerLineItem | null) =>
                setSelectedFieldKey(item ? item.field_key : null)
              }
              copy={copy}
            />

            <EvidencePanel
              evidenceItems={auditCase.evidence_items}
              facts={auditCase.facts}
              onSubmitTextEvidence={handleSubmitTextEvidence}
              onSubmitAudioEvidence={handleSubmitAudioEvidence}
              loading={actionLoading}
              copy={copy}
            />

            <SpokenExplanationCard
              auditCase={auditCase}
              selectedLanguage={selectedLanguage}
              onSummaryPlayed={() => setHasPlayedSummary(true)}
              copy={copy}
            />
          </>
        ) : null}
      </main>

      <WalkthroughModal
        open={walkthroughOpen}
        onClose={() => setWalkthroughOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6 flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs font-semibold text-[#101828] shadow-lg"
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-[#047857] shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-[#B91C1C] shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-[#475467] hover:text-[#101828] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
