"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { LanguageCode } from "@/types/audit";
import { getCapability } from "@/lib/capabilities";
import { getUICopy, type UIStrings } from "@/lib/i18n";
import { getDefaultLocaleDict, loadLocaleDict, type LocaleDict } from "@/lib/locales";

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  copy: UIStrings;
  t: LocaleDict;
  isRtl: boolean;
  localeReady: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "mehnat_preferred_language";
const loadedFonts = new Set<string>();

function ensureIndicFontLoaded(fontFamily?: string) {
  if (!fontFamily || fontFamily === "Inter" || typeof document === "undefined") return;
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
  const [t, setT] = useState<LocaleDict>(getDefaultLocaleDict);
  const [localeReady, setLocaleReady] = useState(false);

  useEffect(() => {
    let initial: LanguageCode = "hi-IN";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved) initial = saved;
    } catch {
      // ignore storage errors
    }
    setLanguageState(initial);
    loadLocaleDict(initial).then((dict) => {
      setT(dict);
      setLocaleReady(true);
    });
  }, []);

  const cap = getCapability(language);
  const isRtl = cap.direction === "rtl";

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = cap.browserLocale;
    document.documentElement.dir = cap.direction;
    ensureIndicFontLoaded(cap.fontFamily);
  }, [cap]);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    loadLocaleDict(lang).then((dict) => setT(dict));
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        copy: getUICopy(language),
        t,
        isRtl,
        localeReady,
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
      t: getDefaultLocaleDict(),
      isRtl: false,
      localeReady: true,
    };
  }
  return ctx;
}
