"use client";

import React, { useState } from "react";
import { Calculator, ChevronDown, ChevronUp, Info } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatTemplate } from "@/components/ui/LocalizedText";

function formatPaise(paise: number): string {
  const rupees = paise / 100;
  const abs = Math.abs(rupees);
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(abs);
  return rupees < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

function parseOptionalNumber(raw: string): {
  kind: "empty" | "invalid" | "negative" | "valid";
  paise: number;
  value: number;
} {
  const trimmed = raw.trim();
  if (trimmed === "") return { kind: "empty", paise: 0, value: 0 };
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return { kind: "invalid", paise: 0, value: 0 };
  if (n < 0) return { kind: "negative", paise: 0, value: n };
  return { kind: "valid", paise: Math.round(n * 100), value: n };
}

export function InteractiveCalculator() {
  const { t } = useLanguage();
  const [daysInput, setDaysInput] = useState("26");
  const [wageInput, setWageInput] = useState("850");
  const [overtimeInput, setOvertimeInput] = useState("2400");
  const [paidInput, setPaidInput] = useState("18000");
  const [advanceInput, setAdvanceInput] = useState("2000");
  const [showFormula, setShowFormula] = useState(false);

  const daysParsed = parseOptionalNumber(daysInput);
  const wageParsed = parseOptionalNumber(wageInput);
  const otParsed = parseOptionalNumber(overtimeInput);
  const paidParsed = parseOptionalNumber(paidInput);
  const advParsed = parseOptionalNumber(advanceInput);

  const daysTooHigh = daysParsed.kind === "valid" && daysParsed.value > 31;
  const hasNegative =
    daysParsed.kind === "negative" ||
    wageParsed.kind === "negative" ||
    otParsed.kind === "negative" ||
    paidParsed.kind === "negative" ||
    advParsed.kind === "negative";

  const hasInvalid =
    daysParsed.kind === "invalid" ||
    wageParsed.kind === "invalid" ||
    otParsed.kind === "invalid" ||
    paidParsed.kind === "invalid" ||
    advParsed.kind === "invalid";

  const canComputeEarnings =
    daysParsed.kind === "valid" &&
    !daysTooHigh &&
    wageParsed.kind === "valid" &&
    (otParsed.kind === "empty" || otParsed.kind === "valid");

  const canComputeBalance =
    canComputeEarnings &&
    paidParsed.kind === "valid" &&
    (advParsed.kind === "empty" || advParsed.kind === "valid") &&
    !hasNegative &&
    !hasInvalid;

  const regularPaise = canComputeEarnings
    ? Math.round(daysParsed.value * wageParsed.paise)
    : null;
  const totalEarningsPaise =
    regularPaise !== null
      ? regularPaise + (otParsed.kind === "valid" ? otParsed.paise : 0)
      : null;

  const balancePaise =
    canComputeBalance && totalEarningsPaise !== null
      ? totalEarningsPaise -
        paidParsed.paise -
        (advParsed.kind === "valid" ? advParsed.paise : 0)
      : null;

  const isOverpaid = balancePaise !== null && balancePaise < 0;
  const isSettled = balancePaise !== null && balancePaise === 0;

  const scenarios = [
    { days: "22", amount: "₹1,100" },
    { days: "26", amount: "₹4,500" },
    { days: "28", amount: "₹6,200" },
  ];

  return (
    <section id="calculator" className="border-b border-[#DFE5E8] bg-[#FAF8F3] py-16 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DFE5E8] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526574]">
            <Calculator className="h-3.5 w-3.5 text-[#A84B08]" aria-hidden="true" />
            {t.calculator.badge}
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">
            {t.calculator.headline}
          </h2>
          <p className="text-base sm:text-lg text-[#526574]">
            {t.calculator.subcopy}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-7 rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#526574] mb-2.5">
                {t.calculator.scenariosLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {scenarios.map((s) => {
                  const active =
                    daysInput === s.days &&
                    wageInput === "850" &&
                    overtimeInput === "2400" &&
                    paidInput === "18000" &&
                    advanceInput === "2000";
                  return (
                    <button
                      key={s.days}
                      type="button"
                      onClick={() => {
                        setDaysInput(s.days);
                        setWageInput("850");
                        setOvertimeInput("2400");
                        setPaidInput("18000");
                        setAdvanceInput("2000");
                      }}
                      className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[#102A43] bg-[#102A43] text-white"
                          : "border-[#DFE5E8] bg-[#FAF8F3] text-[#142B3C] hover:border-[#102A43]/40"
                      }`}
                    >
                      <span dir="ltr" className="inline-block">
                        {formatTemplate(t.calculator.scenarioItem, {
                          days: s.days,
                          amount: s.amount,
                        })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="calc-days" className="block text-sm font-semibold text-[#142B3C] mb-1.5">
                  {t.calculator.workingDays}
                </label>
                <input
                  id="calc-days"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={31}
                  step="0.5"
                  value={daysInput}
                  onChange={(e) => setDaysInput(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:border-[#102A43] focus:outline-none"
                />
                {(daysTooHigh || daysParsed.kind === "negative") && (
                  <p className="mt-1 text-xs font-medium text-[#B42318]">
                    {daysParsed.kind === "negative"
                      ? t.calculator.negativeWarning
                      : t.calculator.daysWarning}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="calc-wage" className="block text-sm font-semibold text-[#142B3C] mb-1.5">
                  {t.calculator.dailyWage}
                </label>
                <input
                  id="calc-wage"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={wageInput}
                  onChange={(e) => setWageInput(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:border-[#102A43] focus:outline-none"
                />
                {wageParsed.kind === "negative" && (
                  <p className="mt-1 text-xs font-medium text-[#B42318]">
                    {t.calculator.negativeWarning}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="calc-ot" className="block text-sm font-semibold text-[#142B3C] mb-1.5">
                  {t.calculator.overtime}
                </label>
                <input
                  id="calc-ot"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={overtimeInput}
                  onChange={(e) => setOvertimeInput(e.target.value)}
                  className={`min-h-[48px] w-full rounded-xl border bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:outline-none ${
                    otParsed.kind === "negative" || otParsed.kind === "invalid"
                      ? "border-[#B42318] ring-1 ring-[#B42318]"
                      : "border-[#DFE5E8] focus:border-[#102A43]"
                  }`}
                />
                {otParsed.kind === "negative" && (
                  <p className="mt-1 text-xs font-medium text-[#B42318]">
                    {t.calculator.negativeWarning}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#526574]">
                  {otParsed.kind === "empty"
                    ? t.calculator.unspecifiedAssumedZero
                    : otParsed.value === 0 && otParsed.kind === "valid"
                      ? t.calculator.confirmedZero
                      : t.calculator.overtimeOptionalHint}
                </p>
              </div>

              <div>
                <label htmlFor="calc-paid" className="block text-sm font-semibold text-[#142B3C] mb-1.5">
                  {t.calculator.paymentsReceived}
                </label>
                <input
                  id="calc-paid"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={paidInput}
                  onChange={(e) => setPaidInput(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:border-[#102A43] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="calc-adv" className="block text-sm font-semibold text-[#142B3C] mb-1.5">
                  {t.calculator.advance}
                </label>
                <input
                  id="calc-adv"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={advanceInput}
                  onChange={(e) => setAdvanceInput(e.target.value)}
                  className={`min-h-[48px] w-full rounded-xl border bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:outline-none ${
                    advParsed.kind === "negative" || advParsed.kind === "invalid"
                      ? "border-[#B42318] ring-1 ring-[#B42318]"
                      : "border-[#DFE5E8] focus:border-[#102A43]"
                  }`}
                />
                {advParsed.kind === "negative" && (
                  <p className="mt-1 text-xs font-medium text-[#B42318]">
                    {t.calculator.negativeWarning}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#526574]">
                  {advParsed.kind === "empty"
                    ? t.calculator.unspecifiedAssumedZero
                    : t.calculator.advanceHint}
                </p>
              </div>
            </div>
            {hasNegative && (
              <p className="text-xs font-semibold text-[#B42318]">
                {t.calculator.negativeWarning}
              </p>
            )}
          </div>

          {/* Live Output */}
          <div className="lg:col-span-5 rounded-2xl border border-[#102A43]/15 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#526574]">
                  {t.calculator.summaryTitle}
                </span>
                <span className="rounded-full border border-[#DFE5E8] bg-[#FAF8F3] px-2.5 py-0.5 text-xs font-medium text-[#526574]">
                  {t.calculator.estimateOnly}
                </span>
              </div>

              {balancePaise === null ? (
                <div className="rounded-2xl border border-[#F59E32]/40 bg-[#FAF8F3] p-5 space-y-1">
                  <p className="text-sm font-bold text-[#A84B08]">
                    {t.calculator.statusInformationRequired}
                  </p>
                  <p className="text-sm text-[#526574]">
                    {canComputeEarnings
                      ? t.calculator.unknownPaymentBody
                      : t.calculator.insufficientBody}
                  </p>
                </div>
              ) : (
                <div className={`rounded-2xl p-5 ${isOverpaid || isSettled ? "bg-[#E8F7EF]" : "bg-[#FAF8F3] border border-[#DFE5E8]"}`}>
                  <p className="text-sm font-medium text-[#526574]">
                    {isOverpaid
                      ? t.calculator.statusOverpaid
                      : isSettled
                        ? t.calculator.statusFullyPaid
                        : t.calculator.statusEstimated}
                  </p>
                  <p
                    dir="ltr"
                    className={`mt-1 text-4xl sm:text-5xl font-extrabold tabular-nums inline-block ${
                      isOverpaid || isSettled ? "text-[#087A55]" : "text-[#102A43]"
                    }`}
                  >
                    {formatPaise(isOverpaid ? Math.abs(balancePaise) : balancePaise)}
                  </p>
                </div>
              )}

              <div className="space-y-3 text-base tabular-nums">
                <div className="flex justify-between border-b border-[#DFE5E8] pb-2">
                  <span className="text-[#526574]">{t.calculator.totalEarnings}</span>
                  <span dir="ltr" className="font-semibold text-[#102A43]">
                    {totalEarningsPaise === null ? "—" : formatPaise(totalEarningsPaise)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#DFE5E8] pb-2">
                  <span className="text-[#526574]">{t.calculator.paidLabel}</span>
                  <span dir="ltr" className="font-semibold text-[#087A55]">
                    {paidParsed.kind === "valid" ? `− ${formatPaise(paidParsed.paise)}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#DFE5E8] pb-2">
                  <span className="text-[#526574]">{t.calculator.advanceLabel}</span>
                  <span dir="ltr" className="font-semibold text-[#102A43]">
                    {advParsed.kind === "valid" ? `− ${formatPaise(advParsed.paise)}` : "—"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowFormula((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102A43] hover:text-[#A84B08] cursor-pointer"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
                <span>{t.calculator.howCalculated}</span>
                {showFormula ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {showFormula && totalEarningsPaise !== null && (
                <div dir="ltr" className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 text-sm text-[#526574] tabular-nums space-y-1">
                  <p>
                    ({daysParsed.value} × {formatPaise(wageParsed.paise)}) +{" "}
                    {formatPaise(otParsed.kind === "valid" ? otParsed.paise : 0)} ={" "}
                    <strong className="text-[#102A43]">{formatPaise(totalEarningsPaise)}</strong>
                  </p>
                  {balancePaise !== null && (
                    <p>
                      {formatPaise(totalEarningsPaise)} − {formatPaise(paidParsed.paise)} −{" "}
                      {formatPaise(advParsed.kind === "valid" ? advParsed.paise : 0)} ={" "}
                      <strong className="text-[#102A43]">{formatPaise(balancePaise)}</strong>
                    </p>
                  )}
                </div>
              )}
            </div>

            <p className="text-xs text-[#526574] leading-relaxed">
              {t.calculator.disclaimer}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
