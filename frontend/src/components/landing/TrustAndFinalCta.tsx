import React from "react";
import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck, Trash2, UserCheck } from "lucide-react";

export function TrustAndFinalCta() {
  const commitments = [
    {
      icon: Lock,
      title: "Clear data purpose",
      body: "Only the work details, voice notes, and payment records you choose to add are used to calculate your wage summary.",
    },
    {
      icon: UserCheck,
      title: "No automatic contractor messages",
      body: "Mehnat AI never contacts your contractor automatically. You review, edit, and choose when to open WhatsApp.",
    },
    {
      icon: Trash2,
      title: "Delete records anytime",
      body: "You can remove individual evidence items or delete an entire wage case from your personal history at any time.",
    },
    {
      icon: ShieldCheck,
      title: "Honest AI boundaries",
      body: "AI assists with transcription and extraction, while deterministic arithmetic computes totals. You confirm disputed numbers.",
    },
  ];

  return (
    <>
      <section className="border-b border-[#DFE5E8] bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <span className="inline-block rounded-full border border-[#DFE5E8] bg-[#FAF8F3] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526574]">
              Privacy &amp; Control
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">
              Your records are personal.
              <br />
              You stay in control.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {commitments.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#DFE5E8] bg-[#FAF8F3] p-6 space-y-3"
                >
                  <Icon className="h-5 w-5 text-[#102A43]" aria-hidden="true" />
                  <h3 className="text-lg font-bold text-[#102A43]">{item.title}</h3>
                  <p className="text-sm text-[#526574] leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-8">
            <Link
              href="/privacy"
              className="text-sm font-semibold text-[#102A43] underline underline-offset-4 hover:text-[#A84B08]"
            >
              Read our full privacy &amp; data handling policy →
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#081F33] py-16 sm:py-24 text-white">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Every day you worked matters.
            </h2>
            <p className="text-lg text-[#CBD5E1]">
              Take the first step towards understanding your wages.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/start"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#F59E32] px-7 text-base font-bold text-[#081F33] hover:bg-[#e58e22] transition-colors"
            >
              <span>Check my wages</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-white/25 px-6 text-base font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Explore the demo
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
