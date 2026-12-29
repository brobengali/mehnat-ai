"use client";

import React, { useState } from "react";
import { Calculator, ChevronDown, ChevronUp, Info } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

function formatInr(val: number): string {
  const abs = Math.abs(val);
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(abs);
  return val < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function InteractiveCalculator() {
  const { t } = useLanguage();
  const [daysInput, setDaysInput] = useState("26");
  const [wageInput, setWageInput] = useState("850");
  const [overtimeInput, setOvertimeInput] = useState("2400");
  const [paidInput, setPaidInput] = useState("18000");
  const [advanceInput, setAdvanceInput] = useState("2000");
  const [showFormula, setShowFormula] = useState(false);

  const parseSafe = (v: string) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const missingDays = daysInput.trim() === "";
  const missingWage = wageInput.trim() === "";
  const insufficientInfo = missingDays || missingWage;

  const days = Math.min(31, parseSafe(daysInput));
  const wage = parseSafe(wageInput);
  const overtime = parseSafe(overtimeInput);
  const paid = parseSafe(paidInput);
  const advance = parseSafe(advanceInput);

  const rawDays = Number(daysInput);
  const daysWarning =
    daysInput !== "" && (!Number.isFinite(rawDays) || rawDays < 0 || rawDays > 31);

  const regular = insufficientInfo ? 0 : Math.round(days * wage * 100) / 100;
  const totalEarnings = insufficientInfo ? 0 : Math.round((regular + overtime) * 100) / 100;
  const balance = insufficientInfo ? 0 : Math.round((totalEarnings - paid - advance) * 100) / 100;
  const isOverpaid = !insufficientInfo && balance < 0;

  const scenarios = [
    { days: "22", label: "22 days → ₹1,100" },
    { days: "26", label: "26 days → ₹4,500" },
    { days: "28", label: "28 days → ₹6,200" },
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
                  const active = daysInput === s.days && wageInput === "850" && overtimeInput === "2400" && paidInput === "18000" && advanceInput === "2000";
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
                      {s.label}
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
                {daysWarning && (
                  <p className="mt-1 text-xs font-medium text-[#B42318]">
                    {t.calculator.daysWarning}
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
                  className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:border-[#102A43] focus:outline-none"
                />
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
                  className="min-h-[48px] w-full rounded-xl border border-[#DFE5E8] bg-white px-4 text-base font-semibold text-[#102A43] tabular-nums focus:border-[#102A43] focus:outline-none"
                />
                <p className="mt-1 text-xs text-[#526574]">
                  {t.calculator.advanceHint}
                </p>
              </div>
            </div>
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

              {insufficientInfo ? (
                <div className="rounded-2xl border border-[#F59E32]/40 bg-[#FAF8F3] p-5 space-y-1">
                  <p className="text-sm font-bold text-[#A84B08]">
                    {t.calculator.insufficientTitle}
                  </p>
                  <p className="text-sm text-[#526574]">
                    {t.calculator.insufficientBody}
                  </p>
                </div>
              ) : (
                <div className={`rounded-2xl p-5 ${isOverpaid ? "bg-[#E8F7EF]" : "bg-[#FAF8F3] border border-[#DFE5E8]"}`}>
                  <p className="text-sm font-medium text-[#526574]">
                    {isOverpaid ? t.calculator.potentialOverpayment : t.calculator.estimatedOutstanding}
                  </p>
                  <p className={`mt-1 text-4xl sm:text-5xl font-extrabold tabular-nums ${isOverpaid ? "text-[#087A55]" : "text-[#102A43]"}`}>
                    {formatInr(isOverpaid ? Math.abs(balance) : balance)}
                  </p>
                </div>
              )}

              <div className="space-y-3 text-base tabular-nums">
                <div className="flex justify-between border-b border-[#DFE5E8] pb-2">
                  <span className="text-[#526574]">{t.calculator.totalEarnings}</span>
                  <span className="font-semibold text-[#102A43]">{formatInr(totalEarnings)}</span>
                </div>
                <div className="flex justify-between border-b border-[#DFE5E8] pb-2">
                  <span className="text-[#526574]">{t.calculator.paidLabel}</span>
                  <span className="font-semibold text-[#087A55]">− {formatInr(paid)}</span>
                </div>
                <div className="flex justify-between border-b border-[#DFE5E8] pb-2">
                  <span className="text-[#526574]">{t.calculator.advanceLabel}</span>
                  <span className="font-semibold text-[#102A43]">− {formatInr(advance)}</span>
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

              {showFormula && (
                <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 text-sm text-[#526574] tabular-nums space-y-1">
                  <p>
                    ({days} days × {formatInr(wage)}) + {formatInr(overtime)} overtime ={" "}
                    <strong className="text-[#102A43]">{formatInr(totalEarnings)}</strong>
                  </p>
                  <p>
                    {formatInr(totalEarnings)} − {formatInr(paid)} paid − {formatInr(advance)} advance ={" "}
                    <strong className="text-[#102A43]">{formatInr(balance)}</strong>
                  </p>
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
