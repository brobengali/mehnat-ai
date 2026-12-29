import React from "react";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function HelpPage() {
  const faqs = [
    {
      q: "What if I don't know my exact daily wage or overtime?",
      a: "During onboarding, choose 'I don't know' or 'Skip for now'. Mehnat AI keeps those items unspecified instead of silently treating them as zero.",
    },
    {
      q: "Why does Mehnat AI ask me to confirm working days?",
      a: "When two records disagree—for example, a contractor voice note says 22 days and a register shows 26—Mehnat AI pauses and lets you decide which count is right.",
    },
    {
      q: "Will my contractor be notified when I upload records?",
      a: "No. Everything stays private to your case until you explicitly review a WhatsApp reminder and choose to send it yourself.",
    },
    {
      q: "What if a photo of my register is blurry?",
      a: "You can add an optional note alongside your photo or enter/correct the working days directly.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102A43]">Help &amp; Guidance</h1>
          <p className="text-base text-[#526574]">
            Clear answers for checking your wages on Mehnat AI.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((f) => (
            <div key={f.q} className="rounded-2xl border border-[#DFE5E8] bg-white p-6 space-y-2">
              <h2 className="text-lg font-bold text-[#102A43]">{f.q}</h2>
              <p className="text-sm sm:text-base text-[#526574]">{f.a}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <Link
            href="/start"
            className="inline-flex min-h-[48px] items-center rounded-xl bg-[#F59E32] px-6 text-sm font-bold text-[#081F33]"
          >
            Start checking my wages
          </Link>
          <Link
            href="/demo"
            className="inline-flex min-h-[48px] items-center rounded-xl border border-[#DFE5E8] bg-white px-5 text-sm font-semibold text-[#102A43]"
          >
            Try interactive demo
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
