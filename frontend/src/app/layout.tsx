import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mehnat AI | Understand Your Wages in Your Language",
  description:
    "Check your earnings, review attendance records and understand outstanding wages using voice notes, payment records and multilingual AI assistance.",
  metadataBase: new URL("https://mehnat-ai-nu.vercel.app"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Mehnat AI | Understand Your Wages in Your Language",
    description:
      "Check your earnings, review attendance records and understand outstanding wages using voice notes, payment records and multilingual AI assistance.",
    type: "website",
    url: "https://mehnat-ai-nu.vercel.app",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen bg-[#FAF8F3] text-[#142B3C] antialiased selection:bg-[#F59E32]/25 selection:text-[#081F33]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
