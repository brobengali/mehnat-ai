"use client";

import React from "react";
import { AudioLines, BookOpenCheck, HelpCircle, Mic } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export function HumanStorySection() {
  const { t } = useLanguage();

  const sources = [
    {
      icon: AudioLines,
      badge: t.story.source1Badge,
      actor: t.story.source1Actor,
      claim: t.story.source1Claim,
      detail: t.story.source1Detail,
      accent: "border-[#DFE5E8] bg-white",
      badgeStyle: "bg-[#FAF8F3] text-[#526574] border-[#DFE5E8]",
    },
    {
      icon: BookOpenCheck,
      badge: t.story.source2Badge,
      actor: t.story.source2Actor,
      claim: t.story.source2Claim,
      detail: t.story.source2Detail,
      accent: "border-[#F59E32] bg-[#FAF8F3]",
      badgeStyle: "bg-[#F59E32]/20 text-[#A84B08] border-[#F59E32]/40",
    },
    {
      icon: Mic,
      badge: t.story.source3Badge,
      actor: t.story.source3Actor,
      claim: t.story.source3Claim,
      detail: t.story.source3Detail,
      accent: "border-[#DFE5E8] bg-white",
      badgeStyle: "bg-[#FAF8F3] text-[#526574] border-[#DFE5E8]",
    },
  ];

  return (
    <section className="border-b border-[#DFE5E8] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block rounded-full border border-[#DFE5E8] bg-[#FAF8F3] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526574]">
            {t.story.badge}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102A43] leading-[1.12]">
            {t.story.headline}
          </h2>
          <p className="text-lg text-[#526574]">{t.story.subcopy}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {sources.map((src) => {
            const Icon = src.icon;
            return (
              <div
                key={src.badge}
                className={`rounded-2xl border p-6 flex flex-col justify-between space-y-5 ${src.accent}`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${src.badgeStyle}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {src.badge}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-[#526574]">
                      {src.actor}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#102A43]">
                      {src.claim}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[#526574] leading-relaxed">
                  {src.detail}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-[#102A43]/15 bg-[#102A43] p-6 sm:p-8 text-white flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <HelpCircle className="h-6 w-6 text-[#F59E32] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-xl font-bold">{t.story.questionTitle}</h3>
              <p className="mt-1 text-sm sm:text-base text-[#CBD5E1] max-w-2xl">
                {t.story.questionBody}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
