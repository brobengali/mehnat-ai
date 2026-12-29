import type { LanguageCode } from "@/types/audit";

export interface LanguageCapability {
  id: LanguageCode;
  nativeName: string;
  englishName: string;
  browserLocale: string;
  direction: "ltr" | "rtl";
  fontFamily: string;
  script: string;
  supportsUI: boolean;
  supportsSTT: boolean;
  supportsDictate: boolean;
  supportsBulbul: boolean;
  supportsMayura: boolean;
  supportsSarvamTranslate: boolean;
  supportsDocumentAI: boolean;
  supportsVoiceAgent: boolean;
  supportsNativeLLM: boolean;
  providerCodes: {
    stt: string;
    realtimeSTT: string;
    dictate: string;
    tts: string;
    translation: string;
    documentAI: string;
    documentTranslation: string;
  };
}

function cap(
  id: LanguageCode,
  nativeName: string,
  englishName: string,
  browserLocale: string,
  script: string,
  fontFamily: string,
  opts?: {
    direction?: "ltr" | "rtl";
    bulbul?: boolean;
    mayura?: boolean;
    voiceAgent?: boolean;
    nativeLLM?: boolean;
    realtimeSTT?: string;
    documentAI?: string;
  }
): LanguageCapability {
  const bulbul = Boolean(opts?.bulbul);
  return {
    id,
    nativeName,
    englishName,
    browserLocale,
    direction: opts?.direction ?? "ltr",
    fontFamily,
    script,
    supportsUI: true,
    supportsSTT: true,
    supportsDictate: true,
    supportsBulbul: bulbul,
    supportsMayura: Boolean(opts?.mayura),
    supportsSarvamTranslate: true,
    supportsDocumentAI: true,
    supportsVoiceAgent: Boolean(opts?.voiceAgent),
    supportsNativeLLM: Boolean(opts?.nativeLLM),
    providerCodes: {
      stt: id,
      realtimeSTT: opts?.realtimeSTT ?? id,
      dictate: id,
      tts: bulbul ? id : "",
      translation: id,
      documentAI: opts?.documentAI ?? id,
      documentTranslation: id,
    },
  };
}

export const LANGUAGE_CAPABILITIES: LanguageCapability[] = [
  cap("hi-IN", "हिन्दी", "Hindi", "hi-IN", "Devanagari", "Noto Sans Devanagari", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("kn-IN", "ಕನ್ನಡ", "Kannada", "kn-IN", "Kannada", "Noto Sans Kannada", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("en-IN", "English", "English", "en-IN", "Latin", "Inter", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("bn-IN", "বাংলা", "Bengali", "bn-IN", "Bengali", "Noto Sans Bengali", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("ta-IN", "தமிழ்", "Tamil", "ta-IN", "Tamil", "Noto Sans Tamil", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("te-IN", "తెలుగు", "Telugu", "te-IN", "Telugu", "Noto Sans Telugu", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("mr-IN", "मराठी", "Marathi", "mr-IN", "Devanagari", "Noto Sans Devanagari", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("gu-IN", "ગુજરાતી", "Gujarati", "gu-IN", "Gujarati", "Noto Sans Gujarati", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("ml-IN", "മലയാളം", "Malayalam", "ml-IN", "Malayalam", "Noto Sans Malayalam", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("pa-IN", "ਪੰਜਾਬੀ", "Punjabi", "pa-IN", "Gurmukhi", "Noto Sans Gurmukhi", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true }),
  cap("od-IN", "ଓଡ଼ିଆ", "Odia", "or-IN", "Odia", "Noto Sans Oriya", { bulbul: true, mayura: true, voiceAgent: true, nativeLLM: true, realtimeSTT: "or-IN", documentAI: "or-IN" }),
  cap("as-IN", "অসমীয়া", "Assamese", "as-IN", "Bengali-Assamese", "Noto Sans Bengali", { voiceAgent: true }),
  cap("ur-IN", "اردو", "Urdu", "ur-IN", "Perso-Arabic", "Noto Sans Arabic", { direction: "rtl" }),
  cap("sa-IN", "संस्कृतम्", "Sanskrit", "sa-IN", "Devanagari", "Noto Sans Devanagari"),
  cap("ks-IN", "کٲشُر", "Kashmiri", "ks-IN", "Perso-Arabic", "Noto Sans Arabic", { direction: "rtl" }),
  cap("kok-IN", "कोंकणी", "Konkani", "kok-IN", "Devanagari", "Noto Sans Devanagari"),
  cap("mai-IN", "मैथिली", "Maithili", "mai-IN", "Devanagari", "Noto Sans Devanagari"),
  cap("mni-IN", "মৈতৈলোন্", "Manipuri", "mni-IN", "Meitei Mayek / Bengali", "Noto Sans Bengali"),
  cap("ne-IN", "नेपाली", "Nepali", "ne-IN", "Devanagari", "Noto Sans Devanagari"),
  cap("brx-IN", "बड़ो", "Bodo", "brx-IN", "Devanagari", "Noto Sans Devanagari"),
  cap("doi-IN", "डोगरी", "Dogri", "doi-IN", "Devanagari", "Noto Sans Devanagari"),
  cap("sat-IN", "ᱥᱟᱱᱛᱟᱲᱤ", "Santali", "sat-IN", "Ol Chiki", "Noto Sans Ol Chiki"),
  cap("sd-IN", "سنڌي", "Sindhi", "sd-IN", "Perso-Arabic", "Noto Sans Arabic", { direction: "rtl" }),
];

export function getCapability(code: LanguageCode): LanguageCapability {
  return (
    LANGUAGE_CAPABILITIES.find((c) => c.id === code) ??
    LANGUAGE_CAPABILITIES.find((c) => c.id === "en-IN")!
  );
}
