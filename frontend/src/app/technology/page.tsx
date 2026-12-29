import React from "react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function TechnologyPage() {
  const stack = [
    { name: "Saaras v2", role: "Multilingual speech-to-text for worker and contractor voice notes." },
    { name: "Document AI", role: "Extracts text from handwritten attendance registers and UPI payment screenshots." },
    { name: "Mayura Translate", role: "Cross-language translation across 22 scheduled Indian languages and English." },
    { name: "Sarvam 105B", role: "Structured fact extraction linking values back to source excerpts." },
    { name: "Sarvam Prism", role: "Calibrated reliability comparison when attendance sources disagree." },
    { name: "Bulbul v3", role: "Spoken wage explanations across 10 Indian languages and English." },
    { name: "Deterministic Python Decimal", role: "All currency arithmetic uses Python Decimal (ROUND_HALF_UP)—never LLM math." },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[900px] flex-1 px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102A43]">
            Technology Architecture
          </h1>
          <p className="text-base text-[#526574]">
            AI handles language and document understanding; deterministic Python handles every rupee.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {stack.map((item) => (
            <div key={item.name} className="rounded-2xl border border-[#DFE5E8] bg-white p-5 space-y-1.5">
              <h2 className="text-base font-bold text-[#102A43]">{item.name}</h2>
              <p className="text-sm text-[#526574]">{item.role}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
