"use client";

import { useState } from "react";
import type {
  ContradictionItem,
  LanguageCode,
  PrismTriageResponse,
} from "@/types/audit";
import { runPrismTriage } from "@/lib/api";
import { AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { LanguageBadge } from "./StatusBadge";

interface Props {
  caseId: string;
  contradictions: ContradictionItem[];
  selectedLanguage: LanguageCode;
  onResolve: (
    contradictionId: string,
    confirmedValue: number,
    note: string
  ) => Promise<void>;
  loading: boolean;
}

export function ContradictionResolver({
  caseId,
  contradictions,
  selectedLanguage,
  onResolve,
  loading,
}: Props) {
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [prismResults, setPrismResults] = useState<
    Record<string, PrismTriageResponse>
  >({});
  const [prismLoading, setPrismLoading] = useState<string | null>(null);

  async function handleRunPrism(contradictionId: string) {
    setPrismLoading(contradictionId);
    try {
      const res = await runPrismTriage(caseId, contradictionId);
      setPrismResults((prev) => ({ ...prev, [contradictionId]: res }));
    } finally {
      setPrismLoading(null);
    }
  }

  if (contradictions.length === 0) return null;

  return (
    <section className="space-y-4">
      {contradictions.map((c) => {
        const prompt =
          selectedLanguage === "hi-IN"
            ? c.clarification_prompt_hi
            : selectedLanguage === "kn-IN"
              ? c.clarification_prompt_kn
              : c.clarification_prompt_en;

        if (c.resolved) {
          return (
            <div
              key={c.id}
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    Resolved: {c.field_label} confirmed as {c.resolved_value}
                  </p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    {c.resolution_note}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                Verified for Python Ledger
              </span>
            </div>
          );
        }

        return (
          <div
            key={c.id}
            className="rounded-2xl border-2 border-amber-300 bg-amber-50/80 p-5 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-amber-950">
                    Contradiction Detected: {c.field_label}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRunPrism(c.id)}
                      disabled={prismLoading === c.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer transition"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {prismLoading === c.id
                        ? "Scoring..."
                        : "Sarvam Prism Triage"}
                    </button>
                    <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      Clarification Required Before Finalizing
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-sm text-amber-900">{prompt}</p>

                {prismResults[c.id] && (
                  <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="font-semibold text-indigo-950 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                        Sarvam Prism Reliability Probabilities
                      </span>
                      <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] text-indigo-700">
                        {prismResults[c.id].provider}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {prismResults[c.id].options.map((opt) => (
                        <div key={opt.label} className="space-y-0.5">
                          <div className="flex items-center justify-between text-slate-700">
                            <span className="font-medium">{opt.label}</span>
                            <span className="font-mono font-semibold text-indigo-700">
                              {Math.round(opt.probability * 100)}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{
                                width: `${Math.round(opt.probability * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {c.conflicting_facts.map((fact) => (
                    <div
                      key={fact.id}
                      className="flex flex-col justify-between rounded-xl border border-amber-200 bg-white p-3.5 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <LanguageBadge language={fact.source_language} />
                          <span className="text-xs text-slate-500">
                            {Math.round(fact.confidence * 100)}% conf.
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-700">
                          {fact.source_title}
                        </p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                          {fact.value}{" "}
                          <span className="text-sm font-normal text-slate-500">
                            {fact.unit}
                          </span>
                        </p>
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                          &ldquo;{fact.translated_excerpt}&rdquo;
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {fact.audio_timestamp_or_region}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          onResolve(
                            c.id,
                            Number(fact.value),
                            `Confirmed ${fact.value} ${fact.unit} from ${fact.source_title}`
                          )
                        }
                        className="mt-3 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition"
                      >
                        Confirm {fact.value} {fact.unit}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-amber-200/70 pt-3">
                  <span className="text-xs font-medium text-amber-900">
                    Or enter another confirmed value:
                  </span>
                  <input
                    type="number"
                    placeholder="e.g. 26"
                    value={customValues[c.id] || ""}
                    onChange={(e) =>
                      setCustomValues((prev) => ({
                        ...prev,
                        [c.id]: e.target.value,
                      }))
                    }
                    className="w-28 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    disabled={loading || !customValues[c.id]}
                    onClick={() =>
                      onResolve(
                        c.id,
                        Number(customValues[c.id]),
                        "Worker entered custom confirmed value"
                      )
                    }
                    className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
                  >
                    Confirm Custom Value
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
