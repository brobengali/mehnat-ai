from __future__ import annotations

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class ProviderCodes:
    stt: str
    realtime_stt: str
    dictate: str
    tts: str
    translation: str
    document_ai: str
    document_translation: str


@dataclass(frozen=True)
class LanguageCapability:
    id: str
    native_name: str
    english_name: str
    browser_locale: str
    direction: Literal["ltr", "rtl"]
    font_family: str
    script: str
    supports_ui: bool
    supports_stt: bool
    supports_dictate: bool
    supports_bulbul: bool
    supports_mayura: bool
    supports_sarvam_translate: bool
    supports_document_ai: bool
    supports_voice_agent: bool
    supports_native_llm: bool
    provider_codes: ProviderCodes


def _cap(
    code: str,
    native_name: str,
    english_name: str,
    browser_locale: str,
    script: str,
    font_family: str,
    *,
    direction: Literal["ltr", "rtl"] = "ltr",
    bulbul: bool = False,
    mayura: bool = False,
    voice_agent: bool = False,
    native_llm: bool = False,
    realtime_stt: str | None = None,
    doc_ai_code: str | None = None,
) -> LanguageCapability:
    return LanguageCapability(
        id=code,
        native_name=native_name,
        english_name=english_name,
        browser_locale=browser_locale,
        direction=direction,
        font_family=font_family,
        script=script,
        supports_ui=True,
        supports_stt=True,
        supports_dictate=True,
        supports_bulbul=bulbul,
        supports_mayura=mayura,
        supports_sarvam_translate=True,
        supports_document_ai=True,
        supports_voice_agent=voice_agent,
        supports_native_llm=native_llm,
        provider_codes=ProviderCodes(
            stt=code,
            realtime_stt=realtime_stt or code,
            dictate=code,
            tts=code if bulbul else "",
            translation=code,
            document_ai=doc_ai_code or code,
            document_translation=code,
        ),
    )


LANGUAGE_CAPABILITIES: dict[str, LanguageCapability] = {
    "hi-IN": _cap("hi-IN", "हिन्दी", "Hindi", "hi-IN", "Devanagari", "Noto Sans Devanagari", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "kn-IN": _cap("kn-IN", "ಕನ್ನಡ", "Kannada", "kn-IN", "Kannada", "Noto Sans Kannada", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "en-IN": _cap("en-IN", "English", "English", "en-IN", "Latin", "Inter", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "bn-IN": _cap("bn-IN", "বাংলা", "Bengali", "bn-IN", "Bengali", "Noto Sans Bengali", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "ta-IN": _cap("ta-IN", "தமிழ்", "Tamil", "ta-IN", "Tamil", "Noto Sans Tamil", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "te-IN": _cap("te-IN", "తెలుగు", "Telugu", "te-IN", "Telugu", "Noto Sans Telugu", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "mr-IN": _cap("mr-IN", "मराठी", "Marathi", "mr-IN", "Devanagari", "Noto Sans Devanagari", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "gu-IN": _cap("gu-IN", "ગુજરાતી", "Gujarati", "gu-IN", "Gujarati", "Noto Sans Gujarati", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "ml-IN": _cap("ml-IN", "മലയാളം", "Malayalam", "ml-IN", "Malayalam", "Noto Sans Malayalam", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "pa-IN": _cap("pa-IN", "ਪੰਜਾਬੀ", "Punjabi", "pa-IN", "Gurmukhi", "Noto Sans Gurmukhi", bulbul=True, mayura=True, voice_agent=True, native_llm=True),
    "od-IN": _cap("od-IN", "ଓଡ଼ିଆ", "Odia", "or-IN", "Odia", "Noto Sans Oriya", bulbul=True, mayura=True, voice_agent=True, native_llm=True, realtime_stt="or-IN", doc_ai_code="or-IN"),
    "as-IN": _cap("as-IN", "অসমীয়া", "Assamese", "as-IN", "Bengali-Assamese", "Noto Sans Bengali", voice_agent=True),
    "ur-IN": _cap("ur-IN", "اردو", "Urdu", "ur-IN", "Perso-Arabic", "Noto Sans Arabic", direction="rtl"),
    "sa-IN": _cap("sa-IN", "संस्कृतम्", "Sanskrit", "sa-IN", "Devanagari", "Noto Sans Devanagari"),
    "ks-IN": _cap("ks-IN", "کٲشُر", "Kashmiri", "ks-IN", "Perso-Arabic", "Noto Sans Arabic", direction="rtl"),
    "kok-IN": _cap("kok-IN", "कोंकणी", "Konkani", "kok-IN", "Devanagari", "Noto Sans Devanagari"),
    "mai-IN": _cap("mai-IN", "मैथिली", "Maithili", "mai-IN", "Devanagari", "Noto Sans Devanagari"),
    "mni-IN": _cap("mni-IN", "মৈতৈলোন্", "Manipuri", "mni-IN", "Meitei Mayek / Bengali", "Noto Sans Bengali"),
    "ne-IN": _cap("ne-IN", "नेपाली", "Nepali", "ne-IN", "Devanagari", "Noto Sans Devanagari"),
    "brx-IN": _cap("brx-IN", "बड़ो", "Bodo", "brx-IN", "Devanagari", "Noto Sans Devanagari"),
    "doi-IN": _cap("doi-IN", "डोगरी", "Dogri", "doi-IN", "Devanagari", "Noto Sans Devanagari"),
    "sat-IN": _cap("sat-IN", "ᱥᱟᱱᱛᱟᱲᱤ", "Santali", "sat-IN", "Ol Chiki", "Noto Sans Ol Chiki"),
    "sd-IN": _cap("sd-IN", "सिंधी / سنڌي", "Sindhi", "sd-IN", "Perso-Arabic", "Noto Sans Arabic", direction="rtl"),
}


def get_language_capability(code: str) -> LanguageCapability:
    return LANGUAGE_CAPABILITIES.get(code, LANGUAGE_CAPABILITIES["en-IN"])


def map_provider_code(
    code: str,
    endpoint: Literal["stt", "realtime_stt", "dictate", "tts", "translation", "document_ai", "document_translation"],
) -> str:
    cap = get_language_capability(code)
    return getattr(cap.provider_codes, endpoint)
