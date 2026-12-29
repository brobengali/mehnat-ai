from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any


@dataclass
class ProviderCallRecord:
    product: str
    model: str
    endpoint: str
    language: str
    latency_ms: int
    status: str  # "live_ok" | "live_error" | "demo_simulated" | "unsupported"
    detail: str = ""


class TelemetryTracker:
    """Tracks real API calls and latencies per case without fabricating metrics."""

    def __init__(self) -> None:
        self._by_case: dict[str, list[ProviderCallRecord]] = {}

    def record(self, case_id: str, item: ProviderCallRecord) -> None:
        self._by_case.setdefault(case_id, []).append(item)

    def get_case_log(self, case_id: str) -> list[dict[str, Any]]:
        return [
            {
                "product": r.product,
                "model": r.model,
                "endpoint": r.endpoint,
                "language": r.language,
                "latency_ms": r.latency_ms,
                "status": r.status,
                "detail": r.detail,
            }
            for r in self._by_case.get(case_id, [])
        ]


telemetry = TelemetryTracker()
