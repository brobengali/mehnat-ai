import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(r"c:\Users\rahul\OneDrive\Desktop\mehnat ai")
LOCALES_DIR = ROOT / "frontend" / "src" / "locales"
ENV_PATH = ROOT / "backend" / ".env"

TARGET_LANGUAGES = [
    "hi-IN", "kn-IN", "bn-IN", "ta-IN", "te-IN", "mr-IN", "gu-IN", "ml-IN",
    "pa-IN", "od-IN", "as-IN", "ur-IN", "sa-IN", "ks-IN", "kok-IN", "mai-IN",
    "mni-IN", "ne-IN", "brx-IN", "doi-IN", "sat-IN", "sd-IN",
]

# Protect product names, markup, and {vars} with PURE NUMERIC tokens [[0]], [[1]] (no letters!)
PROTECTED_RE = re.compile(
    r"(<highlight>|</highlight>|\{[a-zA-Z0-9_]+\}|₹[\d,]+|Mehnat AI|Sarvam AI|Bulbul v3|WhatsApp|UPI|PDF|Saaras|Prism|OTP|INR|API)"
)
BROKEN_TOKEN_RE = re.compile(r"\[\[[^\]]*\]\]|\[[^\]]*टी[^\]]*\]|\[[^\]]*ಟಿ[^\]]*\]|\[[^\]]*ٹی[^\]]*\]")
VAR_RE = re.compile(r"\{[a-zA-Z0-9_]+\}")

# Curated overrides for critical financial glossary & natural hero headlines
CURATED_OVERRIDES: dict[str, dict[str, str]] = {
    "hi-IN": {
        "hero.headline": "क्या आपको अपनी <highlight>मेहनत</highlight> का पूरा पैसा मिला?",
        "hero.subcopy": "अपने काम की जानकारी दें, हाज़िरी और भुगतान की रसीदें जोड़ें। Mehnat AI आपको बताएगा कि आपने कितना कमाया, कितना मिला और कितना बकाया है।",
        "hero.primaryCta": "अपना हिसाब जाँचें",
        "hero.secondaryCta": "डेमो देखें",
        "calculator.advance": "प्राप्त अग्रिम राशि (₹)",
        "calculator.advanceLabel": "अग्रिम राशि की कटौती",
        "calculator.dailyWage": "दैनिक मज़दूरी (₹)",
        "calculator.workingDays": "काम किए गए दिन",
        "calculator.totalEarnings": "कुल कमाई",
        "calculator.paidLabel": "प्राप्त भुगतान",
        "calculator.estimatedOutstanding": "अनुमानित बकाया राशि",
        "calculator.statusOverpaid": "अतिरिक्त भुगतान",
        "calculator.estimateOnly": "केवल अनुमान",
        "calculator.insufficientTitle": "जानकारी अधूरी है",
        "dashboard.advanceDeducted": "अग्रिम राशि की कटौती",
        "dashboard.remainingBalance": "बकाया राशि",
        "dashboard.reviewAttendance": "हाज़िरी की जाँच करें",
        "dashboard.statementTitle": "मज़दूरी का विवरण",
        "dashboard.pendingReview": "पुष्टि बाकी है",
        "dashboard.verifiedBadge": "सत्यापित",
    },
    "bn-IN": {
        "hero.headline": "আপনি কি আপনার <highlight>পরিশ্রমের</highlight> পুরো টাকা পেয়েছেন?",
        "hero.subcopy": "আপনার কাজের বিবরণ, হাজিরা এবং পেমেন্টের রেকর্ড যোগ করুন। Mehnat AI আপনাকে বুঝতে সাহায্য করবে আপনি কত টাকা রোজগার করেছেন, কত পেয়েছেন এবং কত বাকি আছে।",
        "hero.primaryCta": "আমার মজুরি যাচাই করুন",
        "hero.secondaryCta": "ডেমো দেখুন",
    },
    "kn-IN": {
        "hero.headline": "ನಿಮ್ಮ <highlight>ದುಡಿಮೆಗೆ</highlight> ತಕ್ಕ ಪೂರ್ಣ ಕೂಲಿ ಸಿಕ್ಕಿದೆಯೇ?",
        "hero.primaryCta": "ನನ್ನ ಕೂಲಿ ಪರಿಶೀಲಿಸಿ",
        "hero.secondaryCta": "ಡೆಮೊ ನೋಡಿ",
    },
}


def get_api_key() -> str:
    if os.environ.get("SARVAM_API_KEY"):
        return os.environ["SARVAM_API_KEY"].strip()
    if ENV_PATH.exists():
        for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            if line.startswith("SARVAM_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("SARVAM_API_KEY not found")


def flatten(d: dict, prefix: str = "") -> dict[str, str]:
    out: dict[str, str] = {}
    for k, v in d.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, key))
        elif isinstance(v, str):
            out[key] = v
    return out


def unflatten(flat: dict[str, str]) -> dict:
    root: dict = {}
    for k, v in flat.items():
        parts = k.split(".")
        cur = root
        for p in parts[:-1]:
            cur = cur.setdefault(p, {})
        cur[parts[-1]] = v
    return root


def protect_tokens(text: str) -> tuple[str, list[str]]:
    tokens: list[str] = []

    def _repl(m: re.Match) -> str:
        tokens.append(m.group(0))
        return f"[[{len(tokens) - 1}]]"

    return PROTECTED_RE.sub(_repl, text), tokens


def restore_tokens(text: str, tokens: list[str]) -> tuple[str, bool]:
    for i, tok in enumerate(tokens):
        text = text.replace(f"[[{i}]]", tok).replace(f"[[ {i} ]]", tok)
    # Check if any bracketed placeholder remnants survived
    if BROKEN_TOKEN_RE.search(text):
        return text, False
    return text, True


def has_all_vars(en_text: str, tr_text: str) -> bool:
    expected = set(VAR_RE.findall(en_text))
    actual = set(VAR_RE.findall(tr_text))
    if not expected.issubset(actual):
        return False
    if "<highlight>" in en_text and ("<highlight>" not in tr_text or "</highlight>" not in tr_text):
        return False
    return True


def translate_single(api_key: str, text: str, target_lang: str) -> str:
    protected, tokens = protect_tokens(text)
    payload = {
        "input": protected,
        "source_language_code": "en-IN",
        "target_language_code": target_lang,
        "model": "sarvam-translate:v1",
        "mode": "formal",
    }
    for attempt in range(4):
        req = urllib.request.Request(
            "https://api.sarvam.ai/translate",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "api-subscription-key": api_key,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                raw = data.get("translated_text") or text
                restored, ok = restore_tokens(raw, tokens)
                if ok and has_all_vars(text, restored):
                    return restored
                # Retry without protection if token got mangled
                if attempt == 1:
                    payload["input"] = text
                    tokens = []
                    continue
                return restored if not BROKEN_TOKEN_RE.search(restored) else text
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(1.2 * (attempt + 1))
                continue
            raise
    return text


def translate_batch(api_key: str, items: list[tuple[str, str]], target_lang: str) -> dict[str, str]:
    sep = "\n###\n"
    joined = sep.join(v for _, v in items)
    if len(joined) <= 1500 and len(items) > 1:
        try:
            res = translate_single(api_key, joined, target_lang)
            parts = [p.strip() for p in res.split("###")]
            if len(parts) == len(items):
                all_valid = all(
                    not BROKEN_TOKEN_RE.search(parts[i]) and has_all_vars(items[i][1], parts[i])
                    for i in range(len(items))
                )
                if all_valid:
                    return {items[i][0]: parts[i] for i in range(len(items))}
        except Exception:
            pass

    out: dict[str, str] = {}
    for k, v in items:
        try:
            out[k] = translate_single(api_key, v, target_lang)
            time.sleep(0.12)
        except Exception as exc:
            print(f"WARN {target_lang} {k}: {exc}", flush=True)
            out[k] = v
    return out


def is_corrupted_or_missing(val: str, en_val: str) -> bool:
    if not val or not val.strip():
        return True
    if BROKEN_TOKEN_RE.search(val):
        return True
    if not has_all_vars(en_val, val):
        return True
    if val.strip() == en_val.strip():
        return True
    return False


def main():
    api_key = get_api_key()
    master = json.loads((LOCALES_DIR / "en-IN.json").read_text(encoding="utf-8"))
    master_flat = flatten(master)
    report: dict[str, dict[str, int]] = {
        "en-IN": {"total": len(master_flat), "translated": len(master_flat), "broken_placeholders": 0}
    }

    for lang in TARGET_LANGUAGES:
        out_path = LOCALES_DIR / f"{lang}.json"
        existing = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
        existing_flat = flatten(existing)
        overrides = CURATED_OVERRIDES.get(lang, {})

        updated_flat: dict[str, str] = {}
        needs_translation: list[tuple[str, str]] = []

        for k, en_val in master_flat.items():
            if k in overrides:
                updated_flat[k] = overrides[k]
                continue
            cur = existing_flat.get(k, "")
            # Re-translate Sindhi completely if it contains Devanagari (must be Arabic script for RTL)
            if lang == "sd-IN" and any("\u0900" <= ch <= "\u097F" for ch in cur):
                needs_translation.append((k, en_val))
            elif is_corrupted_or_missing(cur, en_val):
                needs_translation.append((k, en_val))
            else:
                updated_flat[k] = cur

        batch_calls = 0
        for i in range(0, len(needs_translation), 8):
            chunk = needs_translation[i : i + 8]
            updated_flat.update(translate_batch(api_key, chunk, lang))
            batch_calls += 1
            time.sleep(0.2)

        ordered = {k: updated_flat.get(k, en_val) for k, en_val in master_flat.items()}
        out_path.write_text(
            json.dumps(unflatten(ordered), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        broken_cnt = sum(1 for v in ordered.values() if BROKEN_TOKEN_RE.search(v))
        non_en = sum(1 for k, v in ordered.items() if v.strip() and v != master_flat[k])
        report[lang] = {
            "total": len(master_flat),
            "translated": len(ordered),
            "native_non_english": non_en,
            "broken_placeholders": broken_cnt,
            "batch_calls": batch_calls,
        }
        print(f"OK {lang}: {non_en}/{len(master_flat)} native, broken={broken_cnt}, batches={batch_calls}", flush=True)

    (LOCALES_DIR / "_coverage_report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
