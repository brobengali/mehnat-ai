"use client";

import { useState } from "react";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import {
  FileText,
  HelpCircle,
  LayoutDashboard,
  Languages,
  ReceiptIndianRupee,
  RotateCcw,
  Volume2,
} from "lucide-react";

interface Props {
  selectedLanguage: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  sarvamMode: "live" | "demo";
  onReset: () => Promise<void>;
  onOpenWalkthrough: () => void;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  copy: UIStrings;
  busy: boolean;
}

export function Navbar({
  selectedLanguage,
  onLanguageChange,
  sarvamMode,
  onReset,
  onOpenWalkthrough,
  activeSection,
  onNavigate,
  copy,
  busy,
}: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const navItems = [
    { id: "overview", label: copy.nav.overview, Icon: LayoutDashboard },
    { id: "evidence", label: copy.nav.evidence, Icon: FileText },
    { id: "ledger", label: copy.nav.ledger, Icon: ReceiptIndianRupee },
    { id: "summary", label: copy.nav.summary, Icon: Volume2 },
  ];

  async function handleConfirmReset() {
    setConfirmOpen(false);
    await onReset();
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Left: Custom Mehnat AI Logo & Brand */}
          <button
            type="button"
            onClick={() => onNavigate("overview")}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-lg cursor-pointer"
          >
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="36" height="36" rx="10" fill="#0F2454" />
              <path
                d="M11 11H24M11 16H22M15.5 11C18.5 11 20.5 13 20.5 15.8C20.5 18.6 18.3 20.5 15 20.5H12.5L21 26.5"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="26" cy="25" r="3" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
            </svg>
            <div>
              <span className="block text-[15px] font-bold tracking-tight text-[#0F2454] leading-tight">
                Mehnat AI
              </span>
              <span className="hidden sm:block text-xs text-[#475467]">
                {copy.brandTagline}
              </span>
            </div>
          </button>

          {/* Center: Desktop Section Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-xl bg-[#F5F7FB] p-1 border border-[#E2E8F0]"
          >
            {navItems.map(({ id, label }) => {
              const isActive = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? "bg-white text-[#0F2454] shadow-2xs"
                      : "text-[#475467] hover:text-[#101828]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right: Language, Sarvam Status, Walkthrough, Reset */}
          <div className="flex items-center gap-2">
            <div
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F5F7FB] px-2.5 py-1 text-xs font-medium text-[#475467]"
              title={
                sarvamMode === "live"
                  ? "Connected to Sarvam AI APIs"
                  : "Running with local fallback"
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  sarvamMode === "live" ? "bg-[#047857]" : "bg-[#B45309]"
                }`}
              />
              <span>
                {sarvamMode === "live" ? copy.sarvamLive : copy.sarvamDemo}
              </span>
            </div>

            <div className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5">
              <Languages className="h-4 w-4 text-[#475467] shrink-0" />
              <select
                aria-label="Select interface language"
                value={selectedLanguage}
                onChange={(e) =>
                  onLanguageChange(e.target.value as LanguageCode)
                }
                className="min-h-[38px] bg-transparent text-xs font-semibold text-[#101828] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenWalkthrough}
              aria-label={copy.walkthroughBtn}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#475467] hover:bg-[#F5F7FB] hover:text-[#101828] transition-colors cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              <span className="hidden lg:inline">{copy.walkthroughBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={busy}
              aria-label={copy.resetDemo}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#475467] hover:bg-[#F5F7FB] hover:text-[#101828] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">{copy.resetDemo}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm md:hidden"
      >
        <div className="grid grid-cols-4">
          {navItems.map(({ id, label, Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isActive ? "text-[#1D4ED8]" : "text-[#475467]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Reset Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2454]/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3
              id="reset-dialog-title"
              className="text-base font-bold text-[#101828]"
            >
              {copy.resetConfirmTitle}
            </h3>
            <p className="mt-2 text-sm text-[#475467]">{copy.resetConfirmBody}</p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#475467] hover:bg-[#F5F7FB] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="min-h-[44px] rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white hover:bg-[#0F2454] cursor-pointer"
              >
                {copy.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
