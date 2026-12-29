"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Camera, CheckCircle2, FileText, Mic, Scale } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Tell us about your work.",
    body: "Speak in your own language—or enter simple numbers step by step. Mention your daily rate, how many days you worked, and any overtime.",
    visualLabel: "Voice Recording • Hindi / Kannada / 10+ Languages",
    quote: "“Maine November mein 26 din kaam kiya. Daily mazdoori ₹850 hai.”",
    icon: Mic,
  },
  {
    num: "02",
    title: "Add your records.",
    body: "Take a photo of the handwritten site attendance register, upload UPI payment screenshots, or attach an audio agreement.",
    visualLabel: "Evidence • Register Photos + UPI Screenshots",
    quote: "26 attendance ticks • ₹18,000 across 3 UPI transfers • ₹2,000 advance",
    icon: Camera,
  },
  {
    num: "03",
    title: "Review the differences.",
    body: "If the contractor's voice note says 22 days but the register shows 26 days, Mehnat AI pauses and asks you to confirm before finalizing.",
    visualLabel: "Conflict Check • Side-by-side impact",
    quote: "Choosing 26 days instead of 22 adds ₹3,400 to your expected wages.",
    icon: Scale,
  },
  {
    num: "04",
    title: "Understand your balance.",
    body: "Get a clear wage statement you can listen to in your language, download as a PDF, or share with your contractor as a respectful WhatsApp message.",
    visualLabel: "Statement & Reminder • You stay in control",
    quote: "₹4,500 estimated remaining balance • Ready to review & share",
    icon: FileText,
  },
];

export function HowItWorksSection() {
  return (
    <section className="border-b border-[#DFE5E8] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-14">
          <span className="inline-block rounded-full border border-[#DFE5E8] bg-[#FAF8F3] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526574]">
            Four Clear Steps
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102A43]">
            From scattered notes to a clear wage statement.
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
            <span>Start checking your wages</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
