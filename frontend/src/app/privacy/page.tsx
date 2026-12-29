import React from "react";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102A43]">
            Privacy &amp; Data Handling
          </h1>
          <p className="text-base text-[#526574]">
            Your wage records belong to you. Here is exactly how Mehnat AI handles your information.
          </p>
        </div>

        <div className="space-y-6 rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 text-sm sm:text-base text-[#142B3C] leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#102A43]">1. What information is collected</h2>
            <p className="text-[#526574]">
              Only the work details, attendance counts, voice recordings, and payment screenshots you explicitly enter or upload into a wage case.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#102A43]">2. Third-party AI processing</h2>
            <p className="text-[#526574]">
              When live AI mode is configured with a Sarvam AI key, audio recordings, translations, and document images are sent to Sarvam AI APIs solely to transcribe, translate, or extract wage facts. In offline/demo mode, no external AI calls are made.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#102A43]">3. Retention &amp; deletion</h2>
            <p className="text-[#526574]">
              Personal cases are stored separately from sample demonstration data. You can delete individual evidence items inside any case or delete an entire case from{" "}
              <Link href="/app/history" className="font-semibold text-[#102A43] underline">
                Previous Wage Records
              </Link>.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#102A43]">4. Contractor communication</h2>
            <p className="text-[#526574]">
              Mehnat AI never sends messages to your contractor automatically. Payment reminders are drafted for your review and only open in WhatsApp after your explicit confirmation.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
