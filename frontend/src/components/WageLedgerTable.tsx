"use client";

import type { ExtractedFact, LedgerLineItem } from "@/types/audit";
import { FileSearch } from "lucide-react";
import { LanguageBadge, VerificationBadge } from "./StatusBadge";

interface Props {
  lineItems: LedgerLineItem[];
  facts: ExtractedFact[];
  selectedFieldKey: string | null;
  onSelectLineItem: (item: LedgerLineItem) => void;
}

export function WageLedgerTable({
  lineItems,
  facts,
  selectedFieldKey,
  onSelectLineItem,
}: Props) {
  const selectedItem = lineItems.find((i) => i.field_key === selectedFieldKey);
  const supportingFacts = selectedItem
    ? facts.filter((f) => selectedItem.supporting_fact_ids.includes(f.id))
    : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Reconstructed Wage Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Deterministic Python calculations. Click any row to inspect supporting evidence lineage.
          </p>
        </div>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-mono text-slate-600">
          Decimal(ROUND_HALF_UP)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3 font-semibold">Particular</th>
              <th className="px-5 py-3 font-semibold">Extracted Details</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold text-right">Evidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lineItems.map((item) => {
              const isSelected = item.field_key === selectedFieldKey;
              const isHighlightRow =
                item.field_key === "total_expected" ||
                item.field_key === "outstanding_amount";
              return (
                <tr
                  key={item.field_key}
                  onClick={() => onSelectLineItem(item)}
                  className={`cursor-pointer transition ${
                    isSelected
                      ? "bg-indigo-50/70"
                      : isHighlightRow
                        ? "bg-slate-50/60 hover:bg-slate-100/70"
                        : "hover:bg-slate-50"
                  }`}
                >
                  <td className="px-5 py-3.5">
                    <div
                      className={
                        isHighlightRow
                          ? "font-semibold text-slate-900"
                          : "font-medium text-slate-800"
                      }
                    >
                      {item.particular}
                    </div>
                    <div className="text-xs text-slate-400">
                      {item.formula_note}
                    </div>
                  </td>
                  <td
                    className={`px-5 py-3.5 font-mono ${
                      item.field_key === "outstanding_amount"
                        ? "text-base font-bold text-rose-700"
                        : isHighlightRow
                          ? "font-bold text-slate-900"
                          : "font-semibold text-slate-800"
                    }`}
                  >
                    {item.formatted_value}
                  </td>
                  <td className="px-5 py-3.5">
                    <VerificationBadge status={item.verification_status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                      <FileSearch className="h-3.5 w-3.5" />
                      {item.supporting_fact_ids.length} source
                      {item.supporting_fact_ids.length === 1 ? "" : "s"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedItem && (
        <div className="border-t border-indigo-100 bg-indigo-50/40 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-indigo-950">
              Evidence Lineage: {selectedItem.particular} (
              {selectedItem.formatted_value})
            </h3>
            <span className="text-xs text-indigo-700">
              {supportingFacts.length} linked fact(s)
            </span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {supportingFacts.map((fact) => (
              <div
                key={fact.id}
                className="rounded-xl border border-indigo-100 bg-white p-3.5 text-xs shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {fact.source_title}
                  </span>
                  <LanguageBadge language={fact.source_language} />
                </div>
                <div className="mt-2 flex items-center justify-between text-slate-600">
                  <span>
                    Extracted:{" "}
                    <strong className="text-slate-900">
                      {fact.value} {fact.unit}
                    </strong>
                  </span>
                  <span>Confidence: {Math.round(fact.confidence * 100)}%</span>
                </div>
                <p className="mt-2 rounded bg-slate-50 p-2 text-slate-700 italic">
                  &ldquo;{fact.original_excerpt}&rdquo;
                </p>
                {fact.source_language !== "en-IN" && (
                  <p className="mt-1 text-slate-500">
                    English: &ldquo;{fact.translated_excerpt}&rdquo;
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Region: {fact.audio_timestamp_or_region}</span>
                  <VerificationBadge status={fact.verification_status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
