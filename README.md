# Mehnat AI

**Tagline:** *Every hour worked deserves to be counted.*

A multilingual AI wage auditor for India's informal workforce, supporting **10 Sarvam Bulbul v3 TTS Indian languages** (plus English) and **22 scheduled Indian languages** via Mayura & Sarvam 105B.

- **Demo Video:** [`mehnat-ai-promo.mp4`](./mehnat-ai-promo.mp4)
- **Live App:** https://mehnat-ai-nu.vercel.app

## The Problem

Consider a construction worker from Bihar working in Bengaluru. His contractor communicates in Kannada, he speaks Hindi, his attendance is recorded in a handwritten register, and his payments arrive through multiple UPI screenshots.

**Mehnat AI** reconstructs a chronological, evidence-backed employment ledger from these fragmented records, detects contradictions before finalizing numbers, and explains the exact outstanding balance in the worker's preferred language.

## Example Reconstructed Ledger

| Particular | Extracted Details |
| --- | --- |
| Working days | `26` |
| Agreed daily wage | `₹850` |
| Regular earnings | `₹22,100` |
| Agreed overtime payment | `₹2,400` |
| Total expected payment | `₹24,500` |
| Payment received | `₹18,000` |
| Confirmed advance | `₹2,000` |
| **Potential outstanding amount** | **`₹4,500`** |

> *"Aapke records ke hisaab se ₹4,500 ka payment abhi baaki dikh raha hai. Kya aap contractor ko payment reminder bhejna chahenge?"*

## Key Capabilities

- **Cross-Language Evidence Reconciliation**: Connects Kannada WhatsApp voice notes, Hindi worker recordings, and English UPI screenshots / handwritten registers into a unified employment record.
- **Contradiction Detection & Clarification**: Flags disagreements across sources (e.g., Contractor claims 22 days, Attendance register shows 26 days, Worker claims 28 days) and blocks ledger finalization until confirmed.
- **Evidence-Based Provenance**: Every extracted fact links back to its original source, audio timestamp or document region, confidence score, and verification status.
- **Deterministic Financial Calculation**: AI handles extraction and translation; Python (`Decimal` with `ROUND_HALF_UP`) performs all financial arithmetic deterministically.
- **Synchronized 22-Language Experience**: Switching the language in the navbar atomically updates the native-script UI, applies the matching Indic Google Font, stops any active audio, and syncs the spoken wage explanation via `/api/cases/{id}/explain`.

## Multilingual Support (22 Scheduled Indian Languages + English)

Mehnat AI supports **all 22 scheduled Indian languages** plus English with native-script UI (`frontend/src/lib/i18n.ts` & `i18n_extra.ts`), dedicated Indic typography (`Noto Sans` families), and backend `LanguageCode` validation (`backend/app/models/schemas.py`):

| Tier | Languages | Capabilities |
| --- | --- | --- |
| **Voice + Full UI + Translation (10 Indian + English)** | Hindi (`hi-IN`), Kannada (`kn-IN`), Bengali (`bn-IN`), Tamil (`ta-IN`), Telugu (`te-IN`), Marathi (`mr-IN`), Gujarati (`gu-IN`), Malayalam (`ml-IN`), Punjabi (`pa-IN`), Odia (`od-IN`), English (`en-IN`) | Native **Sarvam Bulbul v3** TTS, **Mayura** translation, **Sarvam 105B** extraction, native-script UI & Indic fonts |
| **Full UI + Translation (12 Additional Scheduled)** | Assamese (`as-IN`), Urdu (`ur-IN`), Sanskrit (`sa-IN`), Kashmiri (`ks-IN`), Konkani (`kok-IN`), Maithili (`mai-IN`), Manipuri (`mni-IN`), Nepali (`ne-IN`), Bodo (`brx-IN`), Dogri (`doi-IN`), Santali (`sat-IN`), Sindhi (`sd-IN`) | **Mayura** translation, **Sarvam 105B** extraction, native-script UI, Indic fonts & browser TTS fallback |

## Sarvam AI Stack (6 Products Integrated)

| Sarvam Product | Model / Endpoint | Role in Mehnat AI |
| --- | --- | --- |
| **Saaras** | `saaras:v4` (`/speech-to-text`) | Multilingual speech recognition & translation across 23 languages |
| **Dictate** | `POST /v2/dictate` | Clean voice-first onboarding & formatted worker input across 23 languages |
| **Bulbul** | `bulbul:v3` (`/text-to-speech`) | Natural spoken wage explanations across 11 documented languages (10 Indian + English) |
| **Mayura & Sarvam Translate** | `mayura:v1` / `sarvam-translate:v1` (`/translate`) | Conversational (11 languages) and formal (23 languages) translation |
| **Sarvam 105B** | `sarvam-105b` (`/v1/chat/completions`) | Structured employment fact extraction & reasoning |
| **Sarvam Prism** | `sarvam-prism` (`/v2/systemone`) | Decisions API for bounded evidence classification & contradiction triage |
| **Document AI (Sarvam Vision)** | `/doc-ai/v1/job/parse` | Parsing attendance registers, UPI screenshots, agreements & receipts across 23 languages |

## System Architecture

```mermaid
flowchart TD
    A[Voice Notes, Registers & UPI Screenshots] --> B[Saaras STT & Document AI]
    B --> C[Mayura Translate & Sarvam 105B Extraction]
    C --> D[Evidence Ledger]
    D --> E[Contradiction Detection & Sarvam Prism Triage]
    E --> F{Verified Records?}
    F -- No --> G[Multilingual Clarification Prompt]
    G --> E
    F -- Yes --> H[Deterministic Python Wage Calculation]
    H --> I[Payment Discrepancy Report & Contractor Reminder]
    I --> J[Bulbul Multilingual Voice Explanation]
```

## Tech Stack & UI/UX

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS (`frontend/`)
  - **Mobile-first Fintech Design**: Inspired by Linear, Stripe, and Razorpay with `#1D4ED8` primary, `#0F2454` navy, `#F5F7FB` background, tabular numerals (`tabular-nums`), and `Inter` + full Indic `Noto Sans` typography (`Devanagari`, `Kannada`, `Bengali`, `Tamil`, `Telugu`, `Gujarati`, `Malayalam`, `Gurmukhi`, `Oriya`, `Arabic`, `Ol Chiki`).
  - **4-Step Worker Journey**: Progress stepper (`01. Collect evidence` -> `02. Resolve discrepancies` -> `03. Verify wage calculation` -> `04. Explain & request payment`), sticky top navigation, and mobile bottom navigation bar.
  - **Interactive Contradiction Resolution**: Selectable source cards with confidence scores, live recalculated balance preview before confirmation, custom day validation, and Sarvam Prism AI-assisted probability comparison.
  - **Evidence & Wage Statement**: Filterable evidence library (`All`, `Voice notes`, `Attendance`, `Payments`, `Agreements`), text + audio recording/upload modal, responsive Wage Statement with supporting records slide-over drawer, voice-first summary playback, and editable WhatsApp payment reminder preview.
- **Backend**: FastAPI, Python 3.12, Pydantic v2 (`backend/`)
- **AI**: Sarvam AI APIs (`Saaras`, `Bulbul`, `Mayura`, `Sarvam 105B`, `Sarvam Prism`, `Document AI`)
- **Deployment**: Vercel Services (`vercel.json` routing `/api/*` and `/health` to FastAPI and `/*` to Next.js)

## Repository Structure

```text
mehnat-ai/
├── backend/
│   ├── app/
│   │   ├── engine/
│   │   │   ├── calculator.py      # Deterministic Decimal wage calculations & explanations
│   │   │   └── contradiction.py   # Cross-source contradiction detection & resolution
│   │   ├── models/
│   │   │   └── schemas.py         # Pydantic v2 models
│   │   ├── services/
│   │   │   ├── demo_data.py       # Bengaluru construction worker demo case
│   │   │   └── sarvam_client.py   # Sarvam AI client (Live + Demo fallback)
│   │   ├── config.py
│   │   └── main.py                # FastAPI routes
│   ├── tests/
│   │   ├── test_api.py
│   │   └── test_calculator.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/api.ts
│   │   └── types/audit.ts
│   ├── .env.local.example
│   └── package.json
├── vercel.json                    # Vercel Services multi-service config
└── README.md
```

## Local Setup

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run backend unit and API tests:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

- **Backend (`backend/.env`)**: Copy `backend/.env.example` to `backend/.env`.
  - `SARVAM_API_KEY`: Your Sarvam AI subscription key (leave empty for Demo Mode).
  - `DEMO_MODE`: Set to `false` when using a live `SARVAM_API_KEY`.
- **Frontend (`frontend/.env.local`)**: Copy `frontend/.env.local.example` to `frontend/.env.local`.
  - `NEXT_PUBLIC_API_BASE_URL`: Defaults to `http://localhost:8000` in development and relative `/api/...` in production on Vercel.

## Live Deployment

- **Production URL:** https://mehnat-ai-nu.vercel.app
- **GitHub Repository:** https://github.com/brobengali/mehnat-ai
