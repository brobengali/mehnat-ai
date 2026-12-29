"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/types/audit";
import { getUICopy, type UIStrings } from "@/lib/i18n";

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  copy: UIStrings;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "mehnat_preferred_language";

const loadedFonts = new Set<string>();

function ensureIndicFontLoaded(fontFamily?: string) {
  if (!fontFamily || typeof document === "undefined") return;
  document.documentElement.style.setProperty("--font-indic", `"${fontFamily}"`);
  if (loadedFonts.has(fontFamily)) return;
  loadedFonts.add(fontFamily);

  const familyParam = fontFamily.replace(/\s+/g, "+") + ":wght@400;500;600;700";
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
  document.head.appendChild(link);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("hi-IN");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved && LANGUAGE_OPTIONS.some((o) => o.code === saved)) {
        setLanguageState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const meta = LANGUAGE_OPTIONS.find((o) => o.code === language);
  const isRtl = Boolean(meta?.rtl);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = language.split("-")[0];
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    ensureIndicFontLoaded(meta?.fontFamily);
  }, [language, isRtl, meta?.fontFamily]);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        copy: getUICopy(language),
        isRtl,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: "hi-IN",
      setLanguage: () => {},
      copy: getUICopy("hi-IN"),
      isRtl: false,
    };
  }
  return ctx;
}
