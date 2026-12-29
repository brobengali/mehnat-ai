from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Dict

from app.models.schemas import AuditCase

_MONTH_MAX_DAYS: dict[str, int] = {
    "january": 31, "jan": 31,
    "february": 29, "feb": 29,
    "march": 31, "mar": 31,
    "april": 30, "apr": 30,
    "may": 31,
    "june": 30, "jun": 30,
    "july": 31, "jul": 31,
    "august": 31, "aug": 31,
    "september": 30, "sep": 30, "sept": 30,
    "october": 31, "oct": 31,
    "november": 30, "nov": 30,
    "december": 31, "dec": 31,
}


def max_days_for_period(period_label: str) -> int:
    """Return the maximum calendar days for a period label (defaults to 31)."""
    lower = period_label.lower()
    for token, max_days in _MONTH_MAX_DAYS.items():
        if token in lower:
            return max_days
    return 31


def _resolve_store_path() -> Path:
    custom = os.environ.get("MEHNAT_DATA_DIR")
    if custom:
        base = Path(custom)
    else:
        local_dir = Path(__file__).resolve().parents[2] / "data"
        try:
            local_dir.mkdir(parents=True, exist_ok=True)
            base = local_dir
        except OSError:
            base = Path("/tmp/mehnat_data")
    base.mkdir(parents=True, exist_ok=True)
    return base / "cases.json"


class CaseStore:
    """File-backed store for personal cases, isolated from demo sessions."""

    def __init__(self) -> None:
        self._path = _resolve_store_path()
        self._cases: Dict[str, AuditCase] = {}
        self._loaded = False

    def _ensure_loaded(self) -> None:
        if self._loaded:
            return
        self._loaded = True
        if not self._path.exists():
            return
        try:
            raw = json.loads(self._path.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                for cid, payload in raw.items():
                    self._cases[cid] = AuditCase.model_validate(payload)
        except Exception:
            self._cases = {}

    def _persist(self) -> None:
        try:
            serialized = {
                cid: case.model_dump(mode="json")
                for cid, case in self._cases.items()
                if not case.is_demo
            }
            self._path.write_text(
                json.dumps(serialized, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except OSError:
            pass

    def list_personal(self) -> list[AuditCase]:
        self._ensure_loaded()
        return sorted(
            [c for c in self._cases.values() if not c.is_demo],
            key=lambda c: c.created_at,
            reverse=True,
        )

    def get(self, case_id: str) -> AuditCase | None:
        self._ensure_loaded()
        return self._cases.get(case_id)

    def save(self, case: AuditCase) -> AuditCase:
        self._ensure_loaded()
        self._cases[case.case_id] = case
        if not case.is_demo:
            self._persist()
        return case

    def delete(self, case_id: str) -> bool:
        self._ensure_loaded()
        if case_id in self._cases:
            del self._cases[case_id]
            self._persist()
            return True
        return False


case_store = CaseStore()


class DocumentJobStore:
    """File-backed store for async Document AI jobs across serverless cold starts."""

    def __init__(self) -> None:
        self._path = _resolve_store_path().with_name("document_jobs.json")
        self._jobs: Dict[str, dict] = {}
        self._loaded = False

    def _ensure_loaded(self) -> None:
        if self._loaded:
            return
        self._loaded = True
        if not self._path.exists():
            return
        try:
            raw = json.loads(self._path.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                self._jobs = raw
        except Exception:
            self._jobs = {}

    def _persist(self) -> None:
        try:
            self._path.write_text(
                json.dumps(self._jobs, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except OSError:
            pass

    def get(self, job_id: str) -> dict | None:
        self._ensure_loaded()
        return self._jobs.get(job_id)

    def save(self, job_id: str, data: dict) -> dict:
        self._ensure_loaded()
        self._jobs[job_id] = data
        self._persist()
        return data


document_job_store = DocumentJobStore()

