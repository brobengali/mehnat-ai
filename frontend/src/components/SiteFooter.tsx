import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#1D3B58] bg-[#081F33] text-[#FAF8F3]">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <BrandLogo size="md" inverted />
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Every hour worked deserves to be counted. Built for India&apos;s
              informal workforce to review attendance, payments, and wages with
              dignity and clarity.
            </p>
            <p className="text-xs text-[#94A3B8]">
              Multilingual speech, translation &amp; document extraction powered
              by Sarvam AI.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm sm:grid-cols-3">
            <Link href="/how-it-works" className="text-[#CBD5E1] hover:text-white">
              How it works
            </Link>
            <Link href="/#languages" className="text-[#CBD5E1] hover:text-white">
              Languages
            </Link>
            <Link href="/help" className="text-[#CBD5E1] hover:text-white">
              Help
            </Link>
            <Link href="/privacy" className="text-[#CBD5E1] hover:text-white">
              Privacy
            </Link>
            <Link href="/technology" className="text-[#CBD5E1] hover:text-white">
              Technology
            </Link>
            <a
              href="https://github.com/brobengali/mehnat-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#CBD5E1] hover:text-white"
            >
              GitHub
            </a>
          </div>
        </div>

        <div className="mt-10 border-t border-[#1D3B58] pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#94A3B8]">
          <span>Mehnat AI — Wage clarity in your own language.</span>
          <span>Estimates are based on worker-provided records, not legal advice.</span>
        </div>
      </div>
    </footer>
  );
}
