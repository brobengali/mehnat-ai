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

PLACEHOLDER_RE = re.compile(r"(\{[^}]+\}|₹[\d,]+|Mehnat AI|Sarvam AI|Bulbul v3|WhatsApp|UPI|PDF)")
SEP = "\n###\n"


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
        return f"[[T{len(tokens) - 1}]]"

    return PLACEHOLDER_RE.sub(_repl, text), tokens


def restore_tokens(text: str, tokens: list[str]) -> str:
    for i, tok in enumerate(tokens):
        text = text.replace(f"[[T{i}]]", tok).replace(f"[[ T{i} ]]", tok)
    return text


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
                translated = data.get("translated_text") or text
                return restore_tokens(translated, tokens)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
    return text


def translate_batch(api_key: str, items: list[tuple[str, str]], target_lang: str) -> dict[str, str]:
    joined = SEP.join(v for _, v in items)
    if len(joined) <= 1600 and len(items) > 1:
        try:
            res = translate_single(api_key, joined, target_lang)
            parts = [p.strip() for p in res.split("###")]
            if len(parts) == len(items):
                return {k: parts[i] for i, (k, _) in enumerate(items)}
        except Exception:
            pass

    out: dict[str, str] = {}
    for k, v in items:
        try:
            out[k] = translate_single(api_key, v, target_lang)
            time.sleep(0.15)
        except Exception as exc:
            print(f"WARN {target_lang} {k}: {exc}", flush=True)
            out[k] = v
    return out


def main():
    api_key = get_api_key()
    master = json.loads((LOCALES_DIR / "en-IN.json").read_text(encoding="utf-8"))
    master_flat = flatten(master)
    report: dict[str, dict[str, int]] = {
        "en-IN": {"total": len(master_flat), "translated": len(master_flat), "native_non_english": len(master_flat)}
    }

    for lang in TARGET_LANGUAGES:
        out_path = LOCALES_DIR / f"{lang}.json"
        existing = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
        existing_flat = flatten(existing)

        updated_flat: dict[str, str] = {}
        missing_items: list[tuple[str, str]] = []
        for k, en_val in master_flat.items():
            cur = existing_flat.get(k, "").strip()
            if cur and cur != en_val:
                updated_flat[k] = cur
            else:
                missing_items.append((k, en_val))

        batch_calls = 0
        for i in range(0, len(missing_items), 10):
            chunk = missing_items[i : i + 10]
            translated_chunk = translate_batch(api_key, chunk, lang)
            updated_flat.update(translated_chunk)
            batch_calls += 1
            time.sleep(0.25)

        ordered = {k: updated_flat.get(k, en_val) for k, en_val in master_flat.items()}
        out_path.write_text(
            json.dumps(unflatten(ordered), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        non_en = sum(1 for k, v in ordered.items() if v.strip() and v != master_flat[k])
        report[lang] = {
            "total": len(master_flat),
            "translated": len(ordered),
            "native_non_english": non_en,
            "batch_calls": batch_calls,
        }
        print(f"OK {lang}: {non_en}/{len(master_flat)} native (batches: {batch_calls})", flush=True)

    (LOCALES_DIR / "_coverage_report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
