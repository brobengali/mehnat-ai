"use client";

import { useState } from "react";
import type {
  ContradictionItem,
  EvidenceSourceType,
  LanguageCode,
  PrismTriageResponse,
  WageLedger,
} from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import { runPrismTriage } from "@/lib/api";
import { formatINR } from "./FinancialOverview";
import { LanguageBadge } from "./StatusBadge";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileText,
  Mic,
  Scale,
  Sparkles,
} from "lucide-react";

interface Props {
  caseId: string;
  contradictions: ContradictionItem[];
  ledger: WageLedger;
  selectedLanguage: LanguageCode;
  onResolve: (
    contradictionId: string,
    confirmedValue: number,
    note: string
  ) => Promise<void>;
  loading: boolean;
  copy: UIStrings;
}

function getSourceIcon(sourceType: EvidenceSourceType) {
  if (sourceType === "contractor_voice" || sourceType === "worker_voice") {
    return Mic;
  }
  if (sourceType === "attendance_register") {
    return ClipboardList;
  }
  return FileText;
}

export function ContradictionResolver({
  caseId,
  contradictions,
  ledger,
  selectedLanguage,
  onResolve,
  loading,
  copy,
}: Props) {
  const [selectedValues, setSelectedValues] = useState<Record<string, number | "custom">>({});
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [customErrors, setCustomErrors] = useState<Record<string, string>>({});
  const [expandedFacts, setExpandedFacts] = useState<Record<string, boolean>>({});
  const [prismResults, setPrismResults] = useState<Record<string, PrismTriageResponse>>({});
  const [prismLoading, setPrismLoading] = useState<string | null>(null);
  const [prismError, setPrismError] = useState<Record<string, string>>({});

  if (contradictions.length === 0) return null;

  async function handleRunPrism(contradictionId: string) {
    setPrismLoading(contradictionId);
    setPrismError((prev) => ({ ...prev, [contradictionId]: "" }));
    try {
      const res = await runPrismTriage(caseId, contradictionId);
      setPrismResults((prev) => ({ ...prev, [contradictionId]: res }));
    } catch {
      setPrismError((prev) => ({
        ...prev,
        [contradictionId]: "Unable to run AI comparison right now. Please try again.",
      }));
    } finally {
      setPrismLoading(null);
    }
  }

  function getChosenDays(c: ContradictionItem): number | null {
    const sel = selectedValues[c.id];
    if (sel === undefined) return null;
    if (sel === "custom") {
      const parsed = Number(customInputs[c.id]);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 31) return null;
      return parsed;
    }
    return sel;
  }

  function computePreviewBalance(days: number): number {
    const dailyWage = Number(ledger.daily_wage_inr) || 0;
    const overtime = Number(ledger.overtime_payment_inr) || 0;
    const received = Number(ledger.payment_received_inr) || 0;
    const advance = Number(ledger.confirmed_advance_inr) || 0;
    return days * dailyWage + overtime - received - advance;
  }

  async function handleConfirm(c: ContradictionItem) {
    const sel = selectedValues[c.id];
    if (sel === undefined) return;

    if (sel === "custom") {
      const parsed = Number(customInputs[c.id]);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 31 || !Number.isInteger(parsed)) {
        setCustomErrors((prev) => ({
          ...prev,
          [c.id]: copy.errors.invalidCustomDays,
        }));
        return;
      }
      setCustomErrors((prev) => ({ ...prev, [c.id]: "" }));
      await onResolve(c.id, parsed, `Worker confirmed ${parsed} days`);
      return;
    }

    const matched = c.conflicting_facts.find((f) => Number(f.value) === sel);
    const note = matched
      ? `Confirmed ${sel} ${matched.unit} from ${matched.source_title}`
      : `Confirmed ${sel}`;
    await onResolve(c.id, sel, note);
  }

  return (
    <section className="space-y-4">
      {contradictions.map((c) => {
        if (c.resolved) {
          return (
            <div
              key={c.id}
              className="rounded-2xl border border-[#047857]/25 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-[#047857]/10 p-2 text-[#047857] shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#101828]">
                    {copy.contradiction.resolvedTitle}: {c.resolved_value} days
                  </p>
                  <p className="text-xs text-[#475467] mt-0.5">
                    {c.resolution_note}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#047857]/20 bg-[#047857]/10 px-3 py-1 text-xs font-semibold text-[#047857]">
                {copy.financial.verifiedBadge}
              </span>
            </div>
          );
        }

        const isWorkingDays = c.field_name === "working_days";
        const heading = isWorkingDays
          ? copy.contradiction.heading
          : `Confirm ${c.field_label}`;
        const description = isWorkingDays
          ? copy.contradiction.description
          : selectedLanguage === "hi-IN"
            ? c.clarification_prompt_hi
            : selectedLanguage === "kn-IN"
              ? c.clarification_prompt_kn
              : c.clarification_prompt_en;

        const chosenDays = getChosenDays(c);
        const previewBalance =
          isWorkingDays && chosenDays !== null
            ? computePreviewBalance(chosenDays)
            : null;
        const prism = prismResults[c.id];

        return (
          <div
            key={c.id}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-5"
          >
            {/* Header + AI Compare Trigger */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8]">
                    <Scale className="h-4 w-4" />
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-[#101828]">
                    {heading}
                  </h2>
                </div>
                <p className="text-sm text-[#475467]">{description}</p>
              </div>

              <button
                type="button"
                onClick={() => handleRunPrism(c.id)}
                disabled={prismLoading === c.id}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] px-4 text-xs font-semibold text-[#0F2454] hover:bg-[#E2E8F0]/60 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
                {prismLoading === c.id
                  ? copy.contradiction.comparingAiBtn
                  : copy.contradiction.compareAiBtn}
              </button>
            </div>

            {prismError[c.id] && (
              <p className="rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/5 px-3.5 py-2.5 text-xs text-[#B91C1C]">
                {prismError[c.id]}
              </p>
            )}

            {/* AI-Assisted Comparison Panel */}
            {prism && (
              <div className="rounded-xl border border-[#1D4ED8]/20 bg-[#F5F7FB] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2454]">
                    <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
                    <span>AI Evidence Comparison</span>
                    <span className="rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                      {copy.contradiction.recommendedLabel}:{" "}
                      {prism.recommended_value}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#475467]">
                    {prism.provider === "sarvam-prism-live"
                      ? "Sarvam Prism (Live)"
                      : "Sarvam Prism (Fallback)"}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {prism.options.map((opt) => {
                    const pct = Math.round(opt.probability * 100);
                    return (
                      <div key={opt.label} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#101828]">
                            {opt.label}
                          </span>
                          <span className="font-bold text-[#1D4ED8] tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white border border-[#E2E8F0]">
                          <div
                            className="h-full rounded-full bg-[#1D4ED8] transition-all duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {opt.rationale && (
                          <p className="text-[11px] text-[#475467]">
                            {opt.rationale}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-[#475467] border-t border-[#E2E8F0] pt-2.5">
                  {copy.contradiction.aiNote}
                </p>
              </div>
            )}

            {/* Three Selectable Evidence Cards */}
            <div
              role="radiogroup"
              aria-label={heading}
              className="grid gap-3 md:grid-cols-3"
            >
              {c.conflicting_facts.map((fact) => {
                const numericVal = Number(fact.value);
                const isSelected = selectedValues[c.id] === numericVal;
                const Icon = getSourceIcon(fact.source_type);
                const isExpanded = !!expandedFacts[fact.id];
                const confPct = Math.round(fact.confidence * 100);

                return (
                  <div
                    key={fact.id}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={0}
                    onClick={() =>
                      setSelectedValues((prev) => ({
                        ...prev,
                        [c.id]: numericVal,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedValues((prev) => ({
                          ...prev,
                          [c.id]: numericVal,
                        }));
                      }
                    }}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      isSelected
                        ? "border-[#1D4ED8] bg-[#1D4ED8]/[0.04] ring-1 ring-[#1D4ED8]"
                        : "border-[#E2E8F0] bg-white hover:border-[#94A3B8]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                              isSelected
                                ? "bg-[#1D4ED8] text-white"
                                : "bg-[#F5F7FB] text-[#0F2454]"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <LanguageBadge language={fact.source_language} />
                        </div>

                        {/* Radio Circle */}
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-[#1D4ED8] bg-[#1D4ED8]"
                              : "border-[#CBD5E1] bg-white"
                          }`}
                        >
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-white" />
                          )}
                        </span>
                      </div>

                      <p className="mt-3 text-xs font-semibold text-[#475467]">
                        {fact.source_title}
                      </p>

                      <p className="mt-1 text-2xl font-bold text-[#101828] tabular-nums">
                        {fact.value}{" "}
                        <span className="text-sm font-medium text-[#475467]">
                          {fact.unit}
                        </span>
                      </p>

                      <p className="mt-1.5 text-xs font-medium text-[#475467]">
                        {confPct}% {copy.contradiction.confidenceLabel}
                      </p>

                      <p className="mt-2.5 text-xs text-[#101828] line-clamp-2">
                        &ldquo;{fact.translated_excerpt}&rdquo;
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedFacts((prev) => ({
                            ...prev,
                            [fact.id]: !prev[fact.id],
                          }));
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            {copy.contradiction.hideDetails}
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            {copy.contradiction.showDetails}
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 space-y-1.5 rounded-lg bg-[#F5F7FB] p-2.5 text-xs text-[#475467]">
                          {fact.source_language !== "en-IN" && (
                            <p className="text-[#101828]">
                              {fact.original_excerpt}
                            </p>
                          )}
                          <p>Location: {fact.audio_timestamp_or_region}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Custom Value + Live Preview + Primary Confirmation */}
            <div className="flex flex-col gap-4 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <label
                  htmlFor={`custom-${c.id}`}
                  className="block text-xs font-semibold text-[#475467]"
                >
                  {copy.contradiction.customLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={`custom-${c.id}`}
                    type="number"
                    min={1}
                    max={31}
                    step={1}
                    placeholder={copy.contradiction.customPlaceholder}
                    value={customInputs[c.id] || ""}
                    onFocus={() =>
                      setSelectedValues((prev) => ({
                        ...prev,
                        [c.id]: "custom",
                      }))
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedValues((prev) => ({
                        ...prev,
                        [c.id]: "custom",
                      }));
                      setCustomInputs((prev) => ({ ...prev, [c.id]: val }));
                      setCustomErrors((prev) => ({ ...prev, [c.id]: "" }));
                    }}
                    className="min-h-[44px] w-32 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#101828] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  {previewBalance !== null && (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] px-3 py-2 text-xs">
                      <span className="text-[#475467]">
                        {copy.contradiction.previewLabel}:{" "}
                      </span>
                      <strong className="text-[#0F2454] tabular-nums">
                        {formatINR(previewBalance)}
                      </strong>
                    </div>
                  )}
                </div>
                {customErrors[c.id] && (
                  <p className="text-xs text-[#B91C1C]">{customErrors[c.id]}</p>
                )}
              </div>

              <button
                type="button"
                disabled={loading || selectedValues[c.id] === undefined}
                onClick={() => handleConfirm(c)}
                className="min-h-[44px] rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white hover:bg-[#0F2454] disabled:opacity-45 transition-colors cursor-pointer shrink-0"
              >
                {copy.contradiction.confirmBtn}
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
