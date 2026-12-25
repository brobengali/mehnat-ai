import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mehnat AI — Multilingual Wage Auditor",
  description:
    "Every hour worked deserves to be counted. Reconstruct employment ledgers from multilingual voice notes, handwritten registers, and UPI receipts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
