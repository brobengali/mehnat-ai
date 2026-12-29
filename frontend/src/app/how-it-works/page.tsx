import React from "react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="flex-1">
        <HowItWorksSection />
      </main>
      <SiteFooter />
    </div>
  );
}
