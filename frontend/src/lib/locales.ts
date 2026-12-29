import enIN from "@/locales/en-IN.json";
import type { LanguageCode } from "@/types/audit";

export type LocaleDict = typeof enIN;

const CACHE: Partial<Record<LanguageCode, LocaleDict>> = {
  "en-IN": enIN,
};

export async function loadLocaleDict(code: LanguageCode): Promise<LocaleDict> {
  if (CACHE[code]) return CACHE[code]!;
  try {
    const mod = (await import(`@/locales/${code}.json`)) as { default: LocaleDict };
    CACHE[code] = mod.default;
    return mod.default;
  } catch {
    return enIN;
  }
}

export function getDefaultLocaleDict(): LocaleDict {
  return enIN;
}
