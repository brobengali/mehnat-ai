"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Mic, Play } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export function HeroSection() {
  const { language } = useLanguage();
  const isHi = language === "hi-IN";

  return (
    <section className="relative overflow-hidden border-b border-[#DFE5E8] bg-[#FAF8F3]">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left editorial column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DFE5E8] bg-white px-3.5 py-1.5 text-sm font-medium text-[#526574]">
              <Mic className="h-4 w-4 text-[#A84B08]" aria-hidden="true" />
              <span>
                {isHi
                  ? "अपनी भाषा में बोलें। अपनी मेहनत का हिसाब समझें।"
                  : "Speak in your language. Understand your wages."}
              </span>
            </div>

            {isHi ? (
              <h1 className="text-[38px] sm:text-[54px] lg:text-[68px] font-extrabold leading-[1.1] tracking-tight text-[#102A43]">
                क्या आपको अपनी{" "}
                <span className="editorial-highlight">मेहनत</span> का पूरा पैसा
                मिला?
              </h1>
            ) : (
              <h1 className="text-[38px] sm:text-[56px] lg:text-[74px] font-extrabold leading-[1.06] tracking-tight text-[#102A43]">
                Did you get paid for{" "}
                <span className="editorial-highlight">every day</span> you
                worked?
              </h1>
            )}

            <p className="max-w-xl text-[17px] sm:text-[19px] leading-relaxed text-[#526574]">
              {isHi
                ? "अपने काम के बारे में बताएं। भुगतान की रसीदें और हाज़िरी जोड़ें। Mehnat AI आपको बताता है कि आपने कितना कमाया, कितना मिला और कितना बकाया है।"
                : "Tell us about your work. Add your payment records. Mehnat AI helps you understand what you earned, what you received and what may still be owed."}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-2">
              <Link
                href="/start"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#F59E32] px-7 text-base font-bold text-[#081F33] hover:bg-[#e58e22] transition-colors"
              >
                <span>{isHi ? "अपना हिसाब जांचें" : "Check my wages"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#102A43]/20 bg-white px-6 text-base font-semibold text-[#102A43] hover:bg-[#FAF8F3] transition-colors"
              >
                <Play className="h-4 w-4 text-[#A84B08]" aria-hidden="true" />
                <span>{isHi ? "इंटरैक्टिव डेमो देखें" : "Try interactive demo"}</span>
              </Link>
            </div>
          </div>

          {/* Right art-directed editorial composition */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DFE5E8] bg-white p-5 sm:p-6">
              {/* Custom Editorial SVG Illustration */}
              <div className="rounded-xl bg-[#FAF8F3] border border-[#DFE5E8] p-4 mb-5">
                <svg
                  viewBox="0 0 420 220"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Illustration of an Indian construction worker reviewing a handwritten attendance register and smartphone wage summary"
                  className="w-full h-auto"
                >
                  {/* Subtle architectural site lines */}
                  <path d="M24 196H396" stroke="#DFE5E8" strokeWidth="2" />
                  <path d="M52 196V56H134V196" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d="M72 90H114M72 120H114M72 150H114" stroke="#DFE5E8" strokeWidth="1.5" />
                  {/* Construction crane silhouette */}
                  <path d="M330 196V34H375M330 34L275 62" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />

                  {/* Dignified worker figure */}
                  <circle cx="176" cy="84" r="24" fill="#E6B89C" stroke="#102A43" strokeWidth="2.5" />
                  {/* Safety helmet */}
                  <path d="M148 80C148 63 160 52 176 52C192 52 204 63 204 80H148Z" fill="#F59E32" stroke="#102A43" strokeWidth="2.5" />
                  <path d="M143 80H209" stroke="#102A43" strokeWidth="3" strokeLinecap="round" />
                  {/* Shirt & shoulders */}
                  <path d="M132 196C132 146 148 122 176 122C204 122 220 146 220 196" fill="#102A43" />
                  <path d="M164 122L176 146L188 122" fill="#FAF8F3" />

                  {/* Smartphone in hand */}
                  <rect x="206" y="110" width="54" height="84" rx="8" fill="#FFFFFF" stroke="#102A43" strokeWidth="2.5" />
                  <rect x="213" y="120" width="40" height="58" rx="4" fill="#E8F7EF" />
                  <path d="M220 134H245M220 146H238" stroke="#087A55" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="233" cy="164" r="7" fill="#087A55" />
                  <path d="M230 164L232.2 166.2L236.5 162" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

                  {/* Handwritten attendance register card */}
                  <rect x="278" y="88" width="110" height="104" rx="6" fill="#FFFFFF" stroke="#102A43" strokeWidth="2" />
                  <rect x="278" y="88" width="110" height="22" rx="6" fill="#102A43" />
                  <path d="M292 99H356" stroke="#F59E32" strokeWidth="2.5" strokeLinecap="round" />
                  {/* Tally marks */}
                  <path d="M294 126V140M301 126V140M308 126V140M315 126V140M291 138L318 128" stroke="#142B3C" strokeWidth="2" strokeLinecap="round" />
                  <path d="M334 126V140M341 126V140M348 126V140M355 126V140M331 138L358 128" stroke="#142B3C" strokeWidth="2" strokeLinecap="round" />
                  <path d="M294 156V170M301 156V170M308 156V170M315 156V170M291 168L318 158" stroke="#142B3C" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="354" cy="164" r="10" fill="#F59E32" fillOpacity="0.25" stroke="#A84B08" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Illustrative Calculation Receipt */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#526574]">
                    {isHi ? "उदाहरण गणना" : "Illustrative Example"}
                  </span>
                  <span className="rounded-full bg-[#FAF8F3] border border-[#DFE5E8] px-2.5 py-0.5 text-xs font-medium text-[#526574]">
                    {isHi ? "नमूना" : "Sample"}
                  </span>
                </div>

                <div className="space-y-1.5 text-sm text-[#142B3C] tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#526574]">26 working days × ₹850/day</span>
                    <span className="font-semibold">₹22,100</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526574]">+ Overtime</span>
                    <span className="font-semibold">₹2,400</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526574]">− Payments received</span>
                    <span className="font-semibold text-[#087A55]">− ₹18,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526574]">− Advance</span>
                    <span className="font-semibold">− ₹2,000</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-[#DFE5E8] pt-3 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-[#102A43]">
                    {isHi ? "अनुमानित बकाया" : "Estimated outstanding"}
                  </span>
                  <span className="text-2xl font-extrabold text-[#A84B08] tabular-nums">
                    ₹4,500
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
