import type { AuditCase } from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import { Check, X } from "lucide-react";

interface StepperProps {
  auditCase: AuditCase;
  hasPlayedSummary: boolean;
  copy: UIStrings;
}

export function AuditProgressStepper({
  auditCase,
  hasPlayedSummary,
  copy,
}: StepperProps) {
  const isFinalized = auditCase.ledger.status === "finalized";
  const hasEvidence = auditCase.evidence_items.length > 0;

  const steps = [
    { num: "01", label: copy.journey.step1, done: hasEvidence, active: !hasEvidence },
    {
      num: "02",
      label: copy.journey.step2,
      done: isFinalized,
      active: hasEvidence && !isFinalized,
    },
    {
      num: "03",
      label: copy.journey.step3,
      done: isFinalized,
      active: false,
    },
    {
      num: "04",
      label: copy.journey.step4,
      done: isFinalized && hasPlayedSummary,
      active: isFinalized && !hasPlayedSummary,
    },
  ];

  return (
    <section
      aria-label={copy.journey.title}
      className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3.5 sm:px-6 shadow-xs"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {steps.map((step) => (
          <div key={step.num} className="flex items-center gap-2.5">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.done
                  ? "bg-[#047857] text-white"
                  : step.active
                    ? "bg-[#1D4ED8] text-white"
                    : "bg-[#F5F7FB] text-[#475467] border border-[#E2E8F0]"
              }`}
            >
              {step.done ? <Check className="h-3.5 w-3.5" /> : step.num}
            </div>
            <div className="min-w-0">
              <span
                className={`block truncate text-xs font-semibold ${
                  step.done || step.active ? "text-[#101828]" : "text-[#475467]"
                }`}
              >
                {step.label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function WalkthroughModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="walkthrough-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2454]/40 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="walkthrough-title" className="text-base font-bold text-[#101828]">
            Judge &amp; Demo Walkthrough
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close walkthrough"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-4 space-y-3 text-sm text-[#475467]">
          <li className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-3">
            <strong className="text-[#101828]">1. Inspect Cross-Language Evidence:</strong>{" "}
            Review Ramesh Kumar&apos;s Kannada contractor voice note, handwritten attendance register, Hindi worker voice note, and English UPI screenshots.
          </li>
          <li className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-3">
            <strong className="text-[#101828]">2. Run AI Comparison &amp; Resolve Contradiction:</strong>{" "}
            Click <em>Compare evidence with AI</em> (Sarvam Prism), select <strong>26 days</strong> (Attendance Register), preview the live balance recalculation, and confirm.
          </li>
          <li className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-3">
            <strong className="text-[#101828]">3. Verify Statement &amp; Listen:</strong>{" "}
            Click any row in the Wage Statement to inspect its supporting records, then click <em>Listen to my summary</em> in Hindi, Kannada, or English (Sarvam Bulbul).
          </li>
          <li className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-3">
            <strong className="text-[#101828]">4. Send WhatsApp Reminder:</strong>{" "}
            Generate and edit the polite Kannada payment reminder for the contractor before opening WhatsApp.
          </li>
        </ol>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white hover:bg-[#0F2454] cursor-pointer"
          >
            Start Exploring
          </button>
        </div>
      </div>
    </div>
  );
}
