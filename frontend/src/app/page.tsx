import React from "react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroSection } from "@/components/landing/HeroSection";
import { HumanStorySection } from "@/components/landing/HumanStorySection";
import { InteractiveCalculator } from "@/components/landing/InteractiveCalculator";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { MultilingualSection } from "@/components/landing/MultilingualSection";
import { TrustAndFinalCta } from "@/components/landing/TrustAndFinalCta";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3]">
      <SiteNav />
      <main className="flex-1">
        <HeroSection />
        <HumanStorySection />
        <InteractiveCalculator />
        <HowItWorksSection />
        <MultilingualSection />
        <TrustAndFinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
