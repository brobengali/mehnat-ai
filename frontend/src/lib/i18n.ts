import type { LanguageCode } from "@/types/audit";
import { UI_COPY_EXTRA } from "./i18n_extra";

export interface UIStrings {
  brandTagline: string;
  nav: {
    overview: string;
    evidence: string;
    ledger: string;
    summary: string;
  };
  sarvamLive: string;
  sarvamDemo: string;
  resetDemo: string;
  resetConfirmTitle: string;
  resetConfirmBody: string;
  cancel: string;
  confirmReset: string;
  walkthroughBtn: string;
  journey: {
    title: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
  };
  worker: {
    contractorLabel: string;
    periodLabel: string;
    locationLabel: string;
    statusFinalized: string;
    statusPending: string;
  };
  financial: {
    estimatedOutstanding: string;
    confirmedOutstanding: string;
    awaitingAttendance: string;
    readyToRequest: string;
    totalEarnings: string;
    paymentReceived: string;
    advanceDeducted: string;
    remainingBalance: string;
    provisionalBadge: string;
    verifiedBadge: string;
    distributionTitle: string;
  };
  contradiction: {
    heading: string;
    description: string;
    resolvedTitle: string;
    confidenceLabel: string;
    showDetails: string;
    hideDetails: string;
    customLabel: string;
    customPlaceholder: string;
    confirmBtn: string;
    previewLabel: string;
    compareAiBtn: string;
    comparingAiBtn: string;
    aiNote: string;
    recommendedLabel: string;
  };
  evidence: {
    heading: string;
    subheading: string;
    addBtn: string;
    filters: {
      all: string;
      voice: string;
      attendance: string;
      payments: string;
      agreements: string;
    };
    originalLabel: string;
    translationLabel: string;
    emptyFilter: string;
  };
  ledger: {
    heading: string;
    subheading: string;
    cols: {
      particulars: string;
      calculation: string;
      amount: string;
      verification: string;
      evidence: string;
    };
    viewSources: string;
    drawerTitle: string;
    close: string;
  };
  voice: {
    heading: string;
    listenBtn: string;
    stopBtn: string;
    loadingBtn: string;
    playingStatus: string;
    retryBtn: string;
    errorMsg: string;
  };
  reminder: {
    heading: string;
    subheading: string;
    draftBtn: string;
    copyBtn: string;
    copiedBtn: string;
    editBtn: string;
    saveEditBtn: string;
    openWhatsappBtn: string;
    whatsappConfirmTitle: string;
    whatsappConfirmBody: string;
    proceedWhatsapp: string;
    englishTranslation: string;
  };
  errors: {
    loadFailed: string;
    retry: string;
    invalidCustomDays: string;
  };
}

export const UI_COPY: Partial<Record<LanguageCode, UIStrings>> & {
  "en-IN": UIStrings;
} = {
  "en-IN": {
    brandTagline: "Every hour worked deserves to be counted.",
    nav: {
      overview: "Overview",
      evidence: "Evidence",
      ledger: "Wage Ledger",
      summary: "Summary",
    },
    sarvamLive: "Sarvam Live",
    sarvamDemo: "Demo Mode",
    resetDemo: "Reset Demo",
    resetConfirmTitle: "Reset demo case?",
    resetConfirmBody:
      "This restores the original Bengaluru construction site records and clears any new evidence or confirmations.",
    cancel: "Cancel",
    confirmReset: "Yes, reset demo",
    walkthroughBtn: "Demo Guide",
    journey: {
      title: "Audit Progress",
      step1: "Collect evidence",
      step2: "Resolve discrepancies",
      step3: "Verify wage calculation",
      step4: "Explain & request payment",
    },
    worker: {
      contractorLabel: "Contractor",
      periodLabel: "Work Period",
      locationLabel: "Work Site",
      statusFinalized: "Verified & Finalized",
      statusPending: "Needs Confirmation",
    },
    financial: {
      estimatedOutstanding: "Estimated outstanding balance",
      confirmedOutstanding: "Confirmed outstanding balance",
      awaitingAttendance: "Awaiting attendance confirmation",
      readyToRequest: "Verified across submitted records",
      totalEarnings: "Total earnings",
      paymentReceived: "Payment received",
      advanceDeducted: "Advance deducted",
      remainingBalance: "Remaining balance",
      provisionalBadge: "Provisional",
      verifiedBadge: "Verified",
      distributionTitle: "Payment breakdown",
    },
    contradiction: {
      heading: "How many days did you work?",
      description:
        "We found three different attendance records. Please confirm the correct one.",
      resolvedTitle: "Attendance confirmed",
      confidenceLabel: "extraction confidence",
      showDetails: "View source details",
      hideDetails: "Hide details",
      customLabel: "Or enter exact days worked (1–31)",
      customPlaceholder: "e.g. 26",
      confirmBtn: "Confirm working days",
      previewLabel: "Recalculated remaining balance preview",
      compareAiBtn: "Compare evidence with AI",
      comparingAiBtn: "Comparing...",
      aiNote:
        "AI scores are advisory only. Your confirmation is required before finalizing wages.",
      recommendedLabel: "AI suggested",
    },
    evidence: {
      heading: "Evidence Library",
      subheading: "Voice notes, attendance registers, agreements, and UPI receipts",
      addBtn: "Add Evidence",
      filters: {
        all: "All",
        voice: "Voice notes",
        attendance: "Attendance",
        payments: "Payments",
        agreements: "Agreements",
      },
      originalLabel: "Original record",
      translationLabel: "English translation",
      emptyFilter: "No evidence items match this filter.",
    },
    ledger: {
      heading: "Wage Statement",
      subheading: "Select any row to inspect the supporting records behind that amount.",
      cols: {
        particulars: "Particulars",
        calculation: "Calculation",
        amount: "Amount",
        verification: "Verification",
        evidence: "Evidence",
      },
      viewSources: "View",
      drawerTitle: "Supporting Records",
      close: "Close",
    },
    voice: {
      heading: "Spoken Wage Summary",
      listenBtn: "Listen to my summary",
      stopBtn: "Stop audio",
      loadingBtn: "Preparing audio...",
      playingStatus: "Playing summary",
      retryBtn: "Retry audio",
      errorMsg: "Could not play audio summary. Please try again.",
    },
    reminder: {
      heading: "Payment Reminder for Contractor",
      subheading: "Preview and edit before sending via WhatsApp",
      draftBtn: "Generate reminder",
      copyBtn: "Copy message",
      copiedBtn: "Copied",
      editBtn: "Edit",
      saveEditBtn: "Done editing",
      openWhatsappBtn: "Open WhatsApp",
      whatsappConfirmTitle: "Open WhatsApp?",
      whatsappConfirmBody:
        "This will open WhatsApp with your pre-filled payment reminder. No message is sent until you press send in WhatsApp.",
      proceedWhatsapp: "Continue to WhatsApp",
      englishTranslation: "English translation",
    },
    errors: {
      loadFailed: "Unable to connect to the Mehnat AI service. Please check your connection.",
      retry: "Retry",
      invalidCustomDays: "Please enter a valid number of days between 1 and 31.",
    },
  },
  "hi-IN": {
    brandTagline: "मेहनत के हर घंटे का सही हिसाब।",
    nav: {
      overview: "सारांश",
      evidence: "सबूत",
      ledger: "वेतन हिसाब",
      summary: "भुगतान",
    },
    sarvamLive: "Sarvam लाइव",
    sarvamDemo: "डेमो मोड",
    resetDemo: "रीसेट करें",
    resetConfirmTitle: "डेमो केस रीसेट करें?",
    resetConfirmBody:
      "इससे बेंगलुरु साइट का मूल रिकॉर्ड वापस आ जाएगा और नए जोड़े गए सबूत हट जाएंगे।",
    cancel: "रद्द करें",
    confirmReset: "हाँ, रीसेट करें",
    walkthroughBtn: "डेमो गाइड",
    journey: {
      title: "जांच की स्थिति",
      step1: "सबूत इकट्ठा करें",
      step2: "अंतर सुलझाएं",
      step3: "वेतन की पुष्टि करें",
      step4: "आवाज़ में सुनें और भेजें",
    },
    worker: {
      contractorLabel: "ठेकेदार",
      periodLabel: "अवधि",
      locationLabel: "कार्यस्थल",
      statusFinalized: "सत्यापित हिसाब",
      statusPending: "पुष्टि बाकी है",
    },
    financial: {
      estimatedOutstanding: "अनुमानित बकाया राशि",
      confirmedOutstanding: "पक्की बकाया राशि",
      awaitingAttendance: "हाज़िरी की पुष्टि बाकी है",
      readyToRequest: "सभी सबूतों से सत्यापित",
      totalEarnings: "कुल कमाई",
      paymentReceived: "मिला हुआ भुगतान",
      advanceDeducted: "एडवांस कटौती",
      remainingBalance: "बकाया राशि",
      provisionalBadge: "अस्थायी",
      verifiedBadge: "सत्यापित",
      distributionTitle: "भुगतान का विवरण",
    },
    contradiction: {
      heading: "आपने कितने दिन काम किया?",
      description:
        "तीन रिकॉर्ड में अलग-अलग दिन लिखे हैं। कृपया सही संख्या चुनें।",
      resolvedTitle: "हाज़िरी की पुष्टि हो गई",
      confidenceLabel: "विश्वसनीयता",
      showDetails: "विवरण देखें",
      hideDetails: "विवरण छिपाएं",
      customLabel: "या सही दिन लिखें (1–31)",
      customPlaceholder: "जैसे 26",
      confirmBtn: "दिनों की पुष्टि करें",
      previewLabel: "पुष्टि के बाद नया बकाया",
      compareAiBtn: "AI से सबूतों की तुलना करें",
      comparingAiBtn: "तुलना हो रही है...",
      aiNote:
        "AI केवल सुझाव देता है। अंतिम हिसाब के लिए आपकी पुष्टि ज़रूरी है।",
      recommendedLabel: "AI सुझाव",
    },
    evidence: {
      heading: "सबूत संग्रह",
      subheading: "वॉइस नोट, हाज़िरी रजिस्टर, समझौता और UPI स्क्रीनशॉट",
      addBtn: "सबूत जोड़ें",
      filters: {
        all: "सभी",
        voice: "वॉइस नोट",
        attendance: "हाज़िरी",
        payments: "भुगतान",
        agreements: "समझौता",
      },
      originalLabel: "मूल रिकॉर्ड",
      translationLabel: "अंग्रेज़ी अनुवाद",
      emptyFilter: "इस श्रेणी में कोई सबूत नहीं है।",
    },
    ledger: {
      heading: "वेतन विवरण",
      subheading: "सहायक सबूत देखने के लिए किसी भी पंक्ति पर क्लिक करें।",
      cols: {
        particulars: "विवरण",
        calculation: "गणना",
        amount: "राशि",
        verification: "स्थिति",
        evidence: "सबूत",
      },
      viewSources: "देखें",
      drawerTitle: "सहायक रिकॉर्ड",
      close: "बंद करें",
    },
    voice: {
      heading: "आवाज़ में वेतन सारांश",
      listenBtn: "मेरा हिसाब सुनें",
      stopBtn: "रोकें",
      loadingBtn: "ऑडियो तैयार हो रहा है...",
      playingStatus: "सारांश चल रहा है",
      retryBtn: "फिर से कोशिश करें",
      errorMsg: "ऑडियो चलाने में समस्या हुई। कृपया पुनः प्रयास करें।",
    },
    reminder: {
      heading: "ठेकेदार को भुगतान संदेश",
      subheading: "WhatsApp पर भेजने से पहले जांचें और संपादित करें",
      draftBtn: "संदेश तैयार करें",
      copyBtn: "कॉपी करें",
      copiedBtn: "कॉपी हो गया",
      editBtn: "बदलें",
      saveEditBtn: "सहेजें",
      openWhatsappBtn: "WhatsApp खोलें",
      whatsappConfirmTitle: "WhatsApp खोलें?",
      whatsappConfirmBody:
        "यह आपके तैयार संदेश के साथ WhatsApp खोलेगा। जब तक आप WhatsApp में भेजें नहीं दबाते, कोई संदेश नहीं जाएगा।",
      proceedWhatsapp: "WhatsApp पर जाएं",
      englishTranslation: "अंग्रेज़ी अनुवाद",
    },
    errors: {
      loadFailed: "Mehnat AI सेवा से जुड़ने में समस्या हुई।",
      retry: "पुनः प्रयास करें",
      invalidCustomDays: "कृपया 1 से 31 के बीच सही दिन दर्ज करें।",
    },
  },
  "kn-IN": {
    brandTagline: "ದುಡಿದ ಪ್ರತಿ ಗಂಟೆಗೂ ಸರಿಯಾದ ಲೆಕ್ಕ ಸಿಗಬೇಕು.",
    nav: {
      overview: "ಸಾರಾಂಶ",
      evidence: "ದಾಖಲೆಗಳು",
      ledger: "ವೇತನ ಲೆಕ್ಕ",
      summary: "ಪಾವತಿ",
    },
    sarvamLive: "Sarvam ಲೈವ್",
    sarvamDemo: "ಡೆಮೊ ಮೋಡ್",
    resetDemo: "ರೀಸೆಟ್",
    resetConfirmTitle: "ಡೆಮೊ ಪ್ರಕರಣವನ್ನು ರೀಸೆಟ್ ಮಾಡುವುದೇ?",
    resetConfirmBody:
      "ಇದು ಮೂಲ ಬೆಂಗಳೂರು ನಿರ್ಮಾಣ ಸ್ಥಳದ ದಾಖಲೆಗಳನ್ನು ಮರುಸ್ಥಾಪಿಸುತ್ತದೆ.",
    cancel: "ರದ್ದುಮಾಡಿ",
    confirmReset: "ಹೌದು, ರೀಸೆಟ್ ಮಾಡಿ",
    walkthroughBtn: "ಡೆಮೊ ಮಾರ್ಗದರ್ಶಿ",
    journey: {
      title: "ಪರಿಶೀಲನಾ ಹಂತಗಳು",
      step1: "ದಾಖಲೆಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ",
      step2: "ವ್ಯತ್ಯಾಸ ಸರಿಪಡಿಸಿ",
      step3: "ವೇತನ ಲೆಕ್ಕ ದೃಢೀಕರಿಸಿ",
      step4: "ಕೇಳಿ ಮತ್ತು ಸಂದೇಶ ಕಳುಹಿಸಿ",
    },
    worker: {
      contractorLabel: "ಗುತ್ತಿಗೆದಾರ",
      periodLabel: "ಅವಧಿ",
      locationLabel: "ಕೆಲಸದ ಸ್ಥಳ",
      statusFinalized: "ದೃಢೀಕೃತ ಲೆಕ್ಕ",
      statusPending: "ದೃಢೀಕರಣ ಬಾಕಿ ಇದೆ",
    },
    financial: {
      estimatedOutstanding: "ಅಂದಾಜು ಬಾಕಿ ಮೊತ್ತ",
      confirmedOutstanding: "ಖಚಿತ ಬಾಕಿ ಮೊತ್ತ",
      awaitingAttendance: "ಹಾಜರಾತಿ ದೃಢೀಕರಣ ಬಾಕಿ ಇದೆ",
      readyToRequest: "ಸಲ್ಲಿಸಿದ ದಾಖಲೆಗಳಿಂದ ದೃಢೀಕರಿಸಲಾಗಿದೆ",
      totalEarnings: "ಒಟ್ಟು ಗಳಿಕೆ",
      paymentReceived: "ಪಡೆದ ಪಾವತಿ",
      advanceDeducted: "ಮುಂಗಡ ಕಡಿತ",
      remainingBalance: "ಬಾಕಿ ಮೊತ್ತ",
      provisionalBadge: "ತಾತ್ಕಾಲಿಕ",
      verifiedBadge: "ದೃಢೀಕೃತ",
      distributionTitle: "ಪಾವತಿ ವಿವರಣೆ",
    },
    contradiction: {
      heading: "ನೀವು ಎಷ್ಟು ದಿನ ಕೆಲಸ ಮಾಡಿದ್ದೀರಿ?",
      description:
        "ಮೂರು ದಾಖಲೆಗಳಲ್ಲಿ ಬೇರೆ ಬೇರೆ ದಿನಗಳಿವೆ. ದಯವಿಟ್ಟು ಸರಿಯಾದ ಸಂಖ್ಯೆಯನ್ನು ದೃಢೀಕರಿಸಿ.",
      resolvedTitle: "ಹಾಜರಾತಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ",
      confidenceLabel: "ವಿಶ್ವಾಸಾರ್ಹತೆ",
      showDetails: "ವಿವರ ನೋಡಿ",
      hideDetails: "ವಿವರ ಮುಚ್ಚಿ",
      customLabel: "ಅಥವಾ ಸರಿಯಾದ ದಿನಗಳನ್ನು ನಮೂದಿಸಿ (1–31)",
      customPlaceholder: "ಉದಾ. 26",
      confirmBtn: "ದಿನಗಳನ್ನು ದೃಢೀಕರಿಸಿ",
      previewLabel: "ದೃಢೀಕರಣದ ನಂತರದ ಬಾಕಿ ಮುನ್ನೋಟ",
      compareAiBtn: "AI ಜೊತೆ ದಾಖಲೆ ಹೋಲಿಸಿ",
      comparingAiBtn: "ಹೋಲಿಸಲಾಗುತ್ತಿದೆ...",
      aiNote:
        "AI ಶಿಫಾರಸು ಕೇವಲ ಸಲಹೆಯಾಗಿದೆ. ಅಂತಿಮ ಲೆಕ್ಕಕ್ಕೆ ನಿಮ್ಮ ದೃಢೀಕರಣ ಅಗತ್ಯ.",
      recommendedLabel: "AI ಸಲಹೆ",
    },
    evidence: {
      heading: "ದಾಖಲೆಗಳ ಗ್ರಂಥಾಲಯ",
      subheading: "ಧ್ವನಿ ಸಂದೇಶಗಳು, ಹಾಜರಾತಿ ಪುಸ್ತಕ, ಒಪ್ಪಂದ ಮತ್ತು UPI ರಸೀದಿಗಳು",
      addBtn: "ದಾಖಲೆ ಸೇರಿಸಿ",
      filters: {
        all: "ಎಲ್ಲಾ",
        voice: "ಧ್ವನಿ ಸಂದೇಶ",
        attendance: "ಹಾಜರಾತಿ",
        payments: "ಪಾವತಿಗಳು",
        agreements: "ಒಪ್ಪಂದ",
      },
      originalLabel: "ಮೂಲ ದಾಖಲೆ",
      translationLabel: "ಇಂಗ್ಲಿಷ್ ಅನುವಾದ",
      emptyFilter: "ಈ ವಿಭಾಗದಲ್ಲಿ ಯಾವುದೇ ದಾಖಲೆಗಳಿಲ್ಲ.",
    },
    ledger: {
      heading: "ವೇತನ ವಿವರ",
      subheading: "ಆಧಾರ ದಾಖಲೆಗಳನ್ನು ನೋಡಲು ಯಾವುದೇ ಸಾಲನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ.",
      cols: {
        particulars: "ವಿವರಗಳು",
        calculation: "ಲೆಕ್ಕಾಚಾರ",
        amount: "ಮೊತ್ತ",
        verification: "ಸ್ಥಿತಿ",
        evidence: "ದಾಖಲೆ",
      },
      viewSources: "ನೋಡಿ",
      drawerTitle: "ಆಧಾರ ದಾಖಲೆಗಳು",
      close: "ಮುಚ್ಚಿ",
    },
    voice: {
      heading: "ಧ್ವನಿಯಲ್ಲಿ ವೇತನ ಸಾರಾಂಶ",
      listenBtn: "ನನ್ನ ಲೆಕ್ಕವನ್ನು ಕೇಳಿ",
      stopBtn: "ನಿಲ್ಲಿಸಿ",
      loadingBtn: "ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...",
      playingStatus: "ಸಾರಾಂಶ ಕೇಳಿಸಲಾಗುತ್ತಿದೆ",
      retryBtn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
      errorMsg: "ಧ್ವನಿ ಸಾರಾಂಶ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
    },
    reminder: {
      heading: "ಗುತ್ತಿಗೆದಾರರಿಗೆ ಪಾವತಿ ಜ್ಞಾಪನೆ",
      subheading: "WhatsApp ಮೂಲಕ ಕಳುಹಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ",
      draftBtn: "ಸಂದೇಶ ರಚಿಸಿ",
      copyBtn: "ನಕಲಿಸಿ",
      copiedBtn: "ನಕಲಿಸಲಾಗಿದೆ",
      editBtn: "ತಿದ್ದುಪಡಿ",
      saveEditBtn: "ಉಳಿಸಿ",
      openWhatsappBtn: "WhatsApp ತೆರೆಯಿರಿ",
      whatsappConfirmTitle: "WhatsApp ತೆರೆಯುವುದೇ?",
      whatsappConfirmBody:
        "ಇದು ನಿಮ್ಮ ಪಾವತಿ ಜ್ಞಾಪನೆ ಸಂದೇಶದೊಂದಿಗೆ WhatsApp ತೆರೆಯುತ್ತದೆ. ನೀವು ಕಳುಹಿಸುವವರೆಗೆ ಯಾವುದೇ ಸಂದೇಶ ಹೋಗುವುದಿಲ್ಲ.",
      proceedWhatsapp: "WhatsApp ಗೆ ಮುಂದುವರಿಯಿರಿ",
      englishTranslation: "ಇಂಗ್ಲಿಷ್ ಅನುವಾದ",
    },
    errors: {
      loadFailed: "Mehnat AI ಸೇವೆಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
      retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
      invalidCustomDays: "ದಯವಿಟ್ಟು 1 ರಿಂದ 31 ರ ನಡುವಿನ ದಿನಗಳನ್ನು ನಮೂದಿಸಿ.",
    },
  },
};

export function getUICopy(language: LanguageCode): UIStrings {
  return UI_COPY[language] ?? UI_COPY_EXTRA[language] ?? UI_COPY["en-IN"];
}
