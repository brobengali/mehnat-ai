"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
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
  localeLoading: boolean;
  localeError: string | null;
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
  const [localeLoading, setLocaleLoading] = useState(false);
  const [localeError, setLocaleError] = useState<string | null>(null);
  const requestVersionRef = useRef(0);

  const applyLanguageAtomic = useCallback(async (targetLang: LanguageCode, markReady = false) => {
    const version = ++requestVersionRef.current;
    setLocaleLoading(true);
    setLocaleError(null);
    try {
      const dict = await loadLocaleDict(targetLang);
      // Drop stale response if a newer language selection occurred
      if (version !== requestVersionRef.current) return;

      const cap = getCapability(targetLang);
      ensureIndicFontLoaded(cap.fontFamily);
      if (typeof document !== "undefined") {
        document.documentElement.lang = cap.browserLocale;
        document.documentElement.dir = cap.direction;
      }
      // Commit dictionary and active language together so mixed-language states never render
      setT(dict);
      setLanguageState(targetLang);
      try {
        window.localStorage.setItem(STORAGE_KEY, targetLang);
      } catch {
        // ignore
      }
      if (markReady) setLocaleReady(true);
    } catch {
      if (version !== requestVersionRef.current) return;
      setLocaleError("Could not load selected language dictionary. Keeping current language.");
      if (markReady) setLocaleReady(true);
    } finally {
      if (version === requestVersionRef.current) {
        setLocaleLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let initial: LanguageCode = "hi-IN";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved) initial = saved;
    } catch {
      // ignore
    }
    applyLanguageAtomic(initial, true);
  }, [applyLanguageAtomic]);

  const cap = getCapability(language);
  const isRtl = cap.direction === "rtl";

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage: (lang) => {
          void applyLanguageAtomic(lang);
        },
        copy: getUICopy(language),
        t,
        isRtl,
        localeReady,
        localeLoading,
        localeError,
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
      localeLoading: false,
      localeError: null,
    };
  }
  return ctx;
}
