"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Camera, CheckCircle2, FileText, Mic, Scale } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export function HowItWorksSection() {
  const { t } = useLanguage();

  const STEPS = [
    {
      num: "01",
      title: t.howItWorks.step1Title,
      body: t.howItWorks.step1Body,
      visualLabel: "Saaras v4 & Dictate",
      quote: "“Maine November mein 26 din kaam kiya. Daily mazdoori ₹850 hai.”",
      icon: Mic,
    },
    {
      num: "02",
      title: t.howItWorks.step2Title,
      body: t.howItWorks.step2Body,
      visualLabel: "Document AI",
      quote: "26 attendance ticks • ₹18,000 across 3 UPI transfers • ₹2,000 advance",
      icon: Camera,
    },
    {
      num: "03",
      title: t.howItWorks.step3Title,
      body: t.howItWorks.step3Body,
      visualLabel: "Sarvam Prism",
      quote: "Choosing 26 days instead of 22 adds ₹3,400 to your expected wages.",
      icon: Scale,
    },
    {
      num: "04",
      title: t.howItWorks.step4Title,
      body: t.howItWorks.step4Body,
      visualLabel: "Bulbul v3 & WhatsApp",
      quote: "₹4,500 estimated remaining balance • Ready to review & share",
      icon: FileText,
    },
  ];

  return (
    <section className="border-b border-[#DFE5E8] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-14">
          <span className="inline-block rounded-full border border-[#DFE5E8] bg-[#FAF8F3] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526574]">
            {t.howItWorks.badge}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102A43]">
            {t.howItWorks.headline}
          </h2>
        </div>

        <div className="space-y-10">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const reversed = idx % 2 === 1;
            return (
              <div
                key={step.num}
                className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 rounded-2xl border border-[#DFE5E8] bg-[#FAF8F3] p-6 sm:p-8"
              >
                <div className={`lg:col-span-6 space-y-3 ${reversed ? "lg:order-2" : ""}`}>
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[#A84B08] tabular-nums">
                    <span>STEP {step.num}</span>
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-bold text-[#102A43]">
                    {step.title}
                  </h3>
                  <p className="text-base sm:text-lg text-[#526574] leading-relaxed">
                    {step.body}
                  </p>
                </div>

                <div className={`lg:col-span-6 ${reversed ? "lg:order-1" : ""}`}>
                  <div className="rounded-xl border border-[#DFE5E8] bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#526574]">
                        <Icon className="h-4 w-4 text-[#102A43]" aria-hidden="true" />
                        {step.visualLabel}
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-[#087A55]" aria-hidden="true" />
                    </div>
                    <p className="text-base font-semibold text-[#102A43]">
                      {step.quote}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex justify-start">
          <Link
            href="/start"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#102A43] px-7 text-base font-bold text-white hover:bg-[#081F33] transition-colors"
          >
            <span>{t.howItWorks.cta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
