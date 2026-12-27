"use client";

import type { ExtractedFact, LedgerLineItem } from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import { ChevronRight, X } from "lucide-react";
import { LanguageBadge, VerificationBadge } from "./StatusBadge";

interface Props {
  lineItems: LedgerLineItem[];
  facts: ExtractedFact[];
  selectedFieldKey: string | null;
  onSelectLineItem: (item: LedgerLineItem | null) => void;
  copy: UIStrings;
}

export function WageLedgerTable({
  lineItems,
  facts,
  selectedFieldKey,
  onSelectLineItem,
  copy,
}: Props) {
  const selectedItem = lineItems.find((i) => i.field_key === selectedFieldKey);
  const supportingFacts = selectedItem
    ? facts.filter((f) => selectedItem.supporting_fact_ids.includes(f.id))
    : [];

  return (
    <>
      <section
        id="ledger"
        className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden"
      >
        <div className="border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-[#101828]">
            {copy.ledger.heading}
          </h2>
          <p className="text-xs text-[#475467] mt-0.5">
            {copy.ledger.subheading}
          </p>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F7FB] text-xs font-semibold uppercase tracking-wide text-[#475467] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-6 py-3">{copy.ledger.cols.particulars}</th>
                <th className="px-4 py-3">{copy.ledger.cols.calculation}</th>
                <th className="px-4 py-3 text-right">{copy.ledger.cols.amount}</th>
                <th className="px-4 py-3">{copy.ledger.cols.verification}</th>
                <th className="px-6 py-3 text-right">{copy.ledger.cols.evidence}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {lineItems.map((item) => {
                const isSelected = item.field_key === selectedFieldKey;
                const isTotal =
                  item.field_key === "total_expected" ||
                  item.field_key === "outstanding_amount";
                const isOutstanding = item.field_key === "outstanding_amount";

                return (
                  <tr
                    key={item.field_key}
                    onClick={() => onSelectLineItem(item)}
                    className={`cursor-pointer transition-colors duration-150 ${
                      isSelected
                        ? "bg-[#1D4ED8]/[0.05]"
                        : isTotal
                          ? "bg-[#F5F7FB]/70 hover:bg-[#F5F7FB]"
                          : "hover:bg-[#F5F7FB]/60"
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <span
                        className={
                          isTotal
                            ? "font-bold text-[#101828]"
                            : "font-medium text-[#101828]"
                        }
                      >
                        {item.particular}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#475467]">
                      {item.formula_note}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right tabular-nums ${
                        isOutstanding
                          ? "text-base font-bold text-[#B91C1C]"
                          : isTotal
                            ? "font-bold text-[#101828]"
                            : "font-semibold text-[#101828]"
                      }`}
                    >
                      {item.formatted_value}
                    </td>
                    <td className="px-4 py-3.5">
                      <VerificationBadge status={item.verification_status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8]">
                        {item.supporting_fact_ids.length}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Records */}
        <div className="divide-y divide-[#E2E8F0] md:hidden">
          {lineItems.map((item) => {
            const isOutstanding = item.field_key === "outstanding_amount";
            return (
              <button
                key={item.field_key}
                type="button"
                onClick={() => onSelectLineItem(item)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F5F7FB] transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-[#101828] truncate">
                    {item.particular}
                  </p>
                  <p className="text-xs text-[#475467] truncate">
                    {item.formula_note}
                  </p>
                  <div className="pt-0.5">
                    <VerificationBadge status={item.verification_status} />
                  </div>
                </div>
                <div className="shrink-0 text-right space-y-1">
                  <p
                    className={`text-base font-bold tabular-nums ${
                      isOutstanding ? "text-[#B91C1C]" : "text-[#101828]"
                    }`}
                  >
                    {item.formatted_value}
                  </p>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1D4ED8]">
                    {item.supporting_fact_ids.length} {copy.ledger.viewSources}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Supporting Records Slide-Over Drawer */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="evidence-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-[#0F2454]/35 backdrop-blur-[1px]"
          onClick={() => onSelectLineItem(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-[#E2E8F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <h3
                  id="evidence-drawer-title"
                  className="text-base font-bold text-[#101828]"
                >
                  {selectedItem.particular}
                </h3>
                <p className="text-xs text-[#475467]">
                  {copy.ledger.drawerTitle} •{" "}
                  <strong className="text-[#101828] tabular-nums">
                    {selectedItem.formatted_value}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLineItem(null)}
                aria-label={copy.ledger.close}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {supportingFacts.map((fact) => (
                <div
                  key={fact.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#101828]">
                      {fact.source_title}
                    </span>
                    <LanguageBadge language={fact.source_language} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#475467]">
                    <span>
                      Value:{" "}
                      <strong className="text-[#101828] tabular-nums">
                        {fact.value} {fact.unit}
                      </strong>
                    </span>
                    <span className="tabular-nums">
                      {Math.round(fact.confidence * 100)}% confidence
                    </span>
                  </div>

                  <p className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs text-[#101828]">
                    &ldquo;{fact.original_excerpt}&rdquo;
                  </p>

                  {fact.source_language !== "en-IN" && (
                    <p className="text-xs text-[#475467]">
                      English: &ldquo;{fact.translated_excerpt}&rdquo;
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 text-[11px] text-[#475467]">
                    <span>{fact.audio_timestamp_or_region}</span>
                    <VerificationBadge status={fact.verification_status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
