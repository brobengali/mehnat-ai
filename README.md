# Mehnat AI

**Tagline:** *Every hour worked deserves to be counted.*

A multilingual AI wage auditor for India's informal workforce. Mehnat AI reconstructs chronological employment ledgers from fragmented evidence—WhatsApp voice notes (Kannada/Hindi), handwritten attendance registers, UPI payment screenshots, and salary agreements—detects cross-source contradictions, performs deterministic financial calculations in Python, and delivers spoken explanations in the worker's preferred language.

## Architecture

- **Frontend (`frontend/`)**: Next.js 15, TypeScript, Tailwind CSS
- **Backend (`backend/`)**: FastAPI, Pydantic v2, Python `Decimal` deterministic wage engine
- **Sarvam AI Integration (`backend/app/services/sarvam_client.py`)**:
  - **Saaras (`saaras:v2`)**: Multilingual speech recognition (Hindi, Kannada, English)
  - **Bulbul (`bulbul:v2`)**: Spoken explanations in the worker's preferred language
  - **Sarvam Translate**: Cross-language translation (Kannada ↔ Hindi ↔ English)
  - **Sarvam LLM (`sarvam-m`)**: Structured fact extraction from transcripts and OCR text
  - Runs in **Demo Mode** out-of-the-box when `SARVAM_API_KEY` is unset, and switches to **Live Mode** when `SARVAM_API_KEY` is provided and `DEMO_MODE=false`.

## Quick Start

### 1. Backend (FastAPI + Python)

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Frontend (Next.js)

```powershell
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the Mehnat AI Wage Auditor dashboard.

## Environment Variables

- **Backend (`backend/.env`)**: Copy `backend/.env.example` to `backend/.env` and optionally set `SARVAM_API_KEY` and `DEMO_MODE=false` for live Sarvam API calls.
- **Frontend (`frontend/.env.local`)**: Copy `frontend/.env.local.example` to `frontend/.env.local` (defaults to `http://localhost:8000`).
