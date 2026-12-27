import type { Metadata } from "next";
import {
  Inter,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
} from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kannada",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mehnat AI — Multilingual Wage Auditor",
  description:
    "Every hour worked deserves to be counted. Reconstruct employment ledgers from multilingual voice notes, attendance registers, and UPI receipts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoDevanagari.variable} ${notoKannada.variable}`}
    >
      <body className="min-h-screen bg-[#F5F7FB] text-[#101828] text-[14px] leading-relaxed antialiased selection:bg-[#1D4ED8]/15 selection:text-[#0F2454]">
        {children}
      </body>
    </html>
  );
}
