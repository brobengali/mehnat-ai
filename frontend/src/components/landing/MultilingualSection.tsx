"use client";

import React, { useState } from "react";
import { Volume2, Square } from "lucide-react";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@/types/audit";
import { useLanguage } from "@/components/LanguageProvider";
import { getCapability } from "@/lib/capabilities";

const SAMPLES: Record<string, string> = {
  "hi-IN": "आपकी मेहनत का सही हिसाब।",
  "kn-IN": "ನಿಮ್ಮ ದುಡಿಮೆಯ ಸರಿಯಾದ ಲೆಕ್ಕ.",
  "bn-IN": "আপনার পরিশ্রমের সঠিক হিসাব।",
  "ta-IN": "உங்கள் உழைப்பின் சரியான கணக்கு.",
  "te-IN": "మీ శ్రమకు సరైన లెక్క.",
  "mr-IN": "तुमच्या मेहनतीचा योग्य हिशोब.",
  "gu-IN": "તમારી મહેનતનો સાચો હિસાબ.",
  "ml-IN": "നിങ്ങളുടെ അധ്വാനത്തിന്റെ ശരിയായ കണക്ക്.",
  "pa-IN": "ਤੁਹਾਡੀ ਮਿਹਨਤ ਦਾ ਸਹੀ ਹਿਸਾਬ।",
  "od-IN": "ଆପଣଙ୍କ ପରିଶ୍ରମର ସଠିକ୍ ହିସାବ।",
  "kok-IN": "तुमच्या कष्टांचो योग्य हिशोब.",
  "ur-IN": "آپ کی محنت کا صحیح حساب۔",
  "en-IN": "A clear account of your work.",
};

export function MultilingualSection() {
  const { t } = useLanguage();
  const [previewLang, setPreviewLang] = useState<LanguageCode>("hi-IN");
  const [speaking, setSpeaking] = useState(false);

  const previewCap = getCapability(previewLang);
  const previewMeta = LANGUAGE_OPTIONS.find((l) => l.code === previewLang);
  const sampleSentence = SAMPLES[previewLang] ?? SAMPLES["en-IN"];

  function handleSpeak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(sampleSentence);
    utter.lang = previewLang;
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  }

  return (
    <section id="languages" className="border-b border-[#DFE5E8] bg-[#FAF8F3] py-16 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block rounded-full border border-[#DFE5E8] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526574]">
            {t.multilingual.badge}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102A43] leading-[1.12]">
            {t.multilingual.headline}
          </h2>
        </div>

        {/* Interactive Showcase */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap gap-2">
              {Object.keys(SAMPLES).map((code) => {
                const opt = LANGUAGE_OPTIONS.find((l) => l.code === code);
                if (!opt) return null;
                const active = previewLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setSpeaking(false);
                      if (typeof window !== "undefined" && "speechSynthesis" in window) {
                        window.speechSynthesis.cancel();
                      }
                      setPreviewLang(opt.code);
                    }}
                    className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? "border-[#102A43] bg-[#102A43] text-white"
                        : "border-[#DFE5E8] bg-[#FAF8F3] text-[#142B3C] hover:border-[#102A43]/40"
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                );
              })}
            </div>

            <div
              dir={previewCap.direction}
              className="rounded-2xl border border-[#DFE5E8] bg-[#FAF8F3] p-6 space-y-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#526574]">
                {previewMeta?.label} ({previewMeta?.nativeLabel})
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-[#102A43] leading-snug">
                {sampleSentence}
              </p>
              <div className="pt-1 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F59E32] px-4 text-sm font-bold text-[#081F33] hover:bg-[#e58e22] cursor-pointer"
                >
                  {speaking ? (
                    <>
                      <Square className="h-4 w-4" />
                      {t.multilingual.stopPreview}
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4" />
                      {t.multilingual.listenPreview}
                    </>
                  )}
                </button>
                <span className="text-xs text-[#526574]">
                  {previewCap.supportsBulbul
                    ? t.multilingual.bulbulSupported
                    : t.multilingual.browserFallback}
                </span>
              </div>
            </div>
          </div>

          {/* Honest Capability Matrix */}
          <div className="lg:col-span-5 rounded-2xl border border-[#DFE5E8] bg-white p-6 sm:p-8 space-y-4">
            <h3 className="text-lg font-bold text-[#102A43]">
              {t.multilingual.capabilitiesTitle}
            </h3>
            <p className="text-sm text-[#526574]">
              We clearly distinguish what each AI layer supports so you know
              what works natively:
            </p>
            <ul className="space-y-3 text-sm text-[#142B3C]">
              <li className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-3.5">
                <strong className="block text-[#102A43]">Interface Translation (22 + English)</strong>
                <span className="text-[#526574]">Full native-script UI across all 22 scheduled Indian languages, with RTL layout for Urdu &amp; Sindhi.</span>
              </li>
              <li className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-3.5">
                <strong className="block text-[#102A43]">Text-to-Speech Voice (10 Indian + English)</strong>
                <span className="text-[#526574]">Sarvam Bulbul v3 supports Hindi, Kannada, Bengali, Tamil, Telugu, Marathi, Gujarati, Malayalam, Punjabi, Odia &amp; English.</span>
              </li>
              <li className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-3.5">
                <strong className="block text-[#102A43]">Speech Recognition &amp; Document OCR</strong>
                <span className="text-[#526574]">Sarvam Saaras STT &amp; Document AI process voice notes, registers &amp; screenshots with human review before finalizing.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
