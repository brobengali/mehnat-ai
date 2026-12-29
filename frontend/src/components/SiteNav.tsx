"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Languages, Menu, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useLanguage } from "./LanguageProvider";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/types/audit";

export function SiteNav() {
  const { language, setLanguage } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHi = language === "hi-IN";
  const links = [
    { href: "/how-it-works", label: isHi ? "कैसे काम करता है" : "How it works" },
    { href: "/#calculator", label: isHi ? "वेतन कैलकुलेटर" : "Features" },
    { href: "/#languages", label: isHi ? "भाषाएँ" : "Languages" },
    { href: "/privacy", label: isHi ? "गोपनीयता" : "About" },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        scrolled
          ? "bg-[#FAF8F3]/95 backdrop-blur-md border-b border-[#DFE5E8]"
          : "bg-[#FAF8F3]/80 border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Mehnat AI Home" className="shrink-0">
          <BrandLogo size="md" />
        </Link>

        {/* Center links (desktop) */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[15px] font-medium text-[#526574] hover:text-[#102A43] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DFE5E8] bg-white px-2.5">
            <Languages className="h-4 w-4 text-[#526574] shrink-0" aria-hidden="true" />
            <select
              aria-label="Select interface language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="min-h-[40px] max-w-[120px] sm:max-w-[150px] bg-transparent text-sm font-semibold text-[#142B3C] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/demo"
            className="hidden sm:inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#102A43] hover:bg-[#FAF8F3] transition-colors"
          >
            {isHi ? "डेमो देखें" : "Try demo"}
          </Link>

          <Link
            href="/start"
            className="hidden sm:inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#F59E32] px-5 text-sm font-bold text-[#081F33] hover:bg-[#e58e22] transition-colors"
          >
            {isHi ? "अपना हिसाब जांचें" : "Check my wages"}
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={drawerOpen}
            className="inline-flex lg:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#DFE5E8] bg-white text-[#102A43]"
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden border-t border-[#DFE5E8] bg-white px-4 py-4 space-y-2">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-[48px] items-center rounded-xl px-3 text-base font-medium text-[#142B3C] hover:bg-[#FAF8F3]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              href="/demo"
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] text-base font-semibold text-[#102A43]"
            >
              {isHi ? "इंटरैक्टिव डेमो देखें" : "Try interactive demo"}
            </Link>
            <Link
              href="/start"
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-[#F59E32] text-base font-bold text-[#081F33]"
            >
              {isHi ? "अपना हिसाब जांचें" : "Check my wages"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
