from __future__ import annotations

import re
from decimal import Decimal
from typing import Optional

# Deterministic Hindi / Hinglish number phrase parser for financial safety
_SCALE_WORDS: dict[str, Decimal] = {
    "लख": Decimal("100000"),
    "लाख": Decimal("100000"),
    "lakh": Decimal("100000"),
    "हजार": Decimal("1000"),
    "हज़ार": Decimal("1000"),
    "hazaar": Decimal("1000"),
    "hazar": Decimal("1000"),
    "thousand": Decimal("1000"),
    "सौ": Decimal("100"),
    "sau": Decimal("100"),
    "hundred": Decimal("100"),
}

_UNIT_WORDS: dict[str, Decimal] = {
    "एक": Decimal("1"), "ek": Decimal("1"),
    "दो": Decimal("2"), "do": Decimal("2"),
    "तीन": Decimal("3"), "teen": Decimal("3"),
    "चार": Decimal("4"), "char": Decimal("4"), "chaar": Decimal("4"),
    "पांच": Decimal("5"), "पाँच": Decimal("5"), "paanch": Decimal("5"), "panch": Decimal("5"),
    "छह": Decimal("6"), "छः": Decimal("6"), "chhah": Decimal("6"),
    "सात": Decimal("7"), "saat": Decimal("7"),
    "आठ": Decimal("8"), "aath": Decimal("8"),
    "नौ": Decimal("9"), "nau": Decimal("9"),
    "दस": Decimal("10"), "das": Decimal("10"),
    "ग्यारह": Decimal("11"), "gyarah": Decimal("11"),
    "बारह": Decimal("12"), "barah": Decimal("12"),
    "तेरह": Decimal("13"), "terah": Decimal("13"),
    "चौदह": Decimal("14"), "chaudah": Decimal("14"),
    "पंद्रह": Decimal("15"), "पन्द्रह": Decimal("15"), "pandrah": Decimal("15"),
    "सोलह": Decimal("16"), "solah": Decimal("16"),
    "सत्रह": Decimal("17"), "satrah": Decimal("17"),
    "अठारह": Decimal("18"), "अट्ठारह": Decimal("18"), "atharah": Decimal("18"),
    "उन्नीस": Decimal("19"), "unnees": Decimal("19"),
    "बीस": Decimal("20"), "bees": Decimal("20"),
    "पच्चीस": Decimal("25"), "pachchees": Decimal("25"),
    "छब्बीस": Decimal("26"), "chhabbees": Decimal("26"),
    "तीस": Decimal("30"), "tees": Decimal("30"),
    "पचास": Decimal("50"), "pachaas": Decimal("50"),
}


def parse_indic_number_phrase(text: str) -> Optional[Decimal]:
    """
    Parse common Hindi / Hinglish / numeric currency expressions deterministically.
    Examples:
      "850 rupaye daily" -> Decimal("850")
      "साढ़े आठ सौ रुपये" -> Decimal("850")
      "अठारह हज़ार" -> Decimal("18000")
      "एक लाख बीस हज़ार" -> Decimal("120000")
      "बारह हज़ार" -> Decimal("12000")
    """
    cleaned = text.strip().lower()

    # Direct numeric match (supports Indian commas like 1,20,000)
    num_match = re.search(r"₹?\s*(\d[\d,]*(?:\.\d+)?)", cleaned)
    if num_match:
        raw_num = num_match.group(1).replace(",", "")
        try:
            val = Decimal(raw_num)
            # Handle "18 hazaar" or "18 thousand"
            after = cleaned[num_match.end():].strip()
            for scale_tok, mult in _SCALE_WORDS.items():
                if after.startswith(scale_tok):
                    return val * mult
            return val
        except Exception:
            pass

    # Handle "साढ़े X सौ" (e.g., साढ़े आठ सौ = 850) or "साढ़े X हज़ार" (e.g., साढ़े चार हज़ार = 4500)
    tokens = re.findall(r"[^\s,।.?!]+", cleaned)
    total = Decimal("0")
    current = Decimal("0")
    half_next = False
    matched_any = False

    for tok in tokens:
        if tok in ("साढ़े", "साढे", "sadhe"):
            half_next = True
            continue
        if tok in _UNIT_WORDS:
            val = _UNIT_WORDS[tok]
            if half_next:
                val += Decimal("0.5")
                half_next = False
            current += val
            matched_any = True
        elif tok in _SCALE_WORDS:
            mult = _SCALE_WORDS[tok]
            if current == 0:
                current = Decimal("1")
            if half_next:
                current += Decimal("0.5")
                half_next = False
            if mult >= Decimal("1000"):
                total += current * mult
                current = Decimal("0")
            else:
                current *= mult
            matched_any = True

    result = total + current
    return result if matched_any and result > 0 else None
