import fs from "node:fs";
import path from "node:path";

const LOCALES_DIR = path.resolve(process.cwd(), "src", "locales");
const MASTER_PATH = path.join(LOCALES_DIR, "en-IN.json");

const EXPECTED_LANGUAGES = [
  "en-IN", "hi-IN", "kn-IN", "bn-IN", "ta-IN", "te-IN", "mr-IN", "gu-IN",
  "ml-IN", "pa-IN", "od-IN", "as-IN", "ur-IN", "sa-IN", "ks-IN", "kok-IN",
  "mai-IN", "mni-IN", "ne-IN", "brx-IN", "doi-IN", "sat-IN", "sd-IN",
];

const BROKEN_PLACEHOLDER_RE = /\[\[[^\]]*\]\]|\[[^\]]*[\u0900-\u0D7F\u0600-\u06FF][^\]]*\]/;
const VAR_RE = /\{[a-zA-Z0-9_]+\}/g;
const ALLOWLIST_EN = new Set(["Mehnat AI", "Sarvam AI", "Bulbul v3", "WhatsApp", "UPI", "PDF", "Sample"]);

function flatten(obj, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flatten(v, key));
    } else if (typeof v === "string") {
      out[key] = v;
    }
  }
  return out;
}

const masterFlat = flatten(JSON.parse(fs.readFileSync(MASTER_PATH, "utf-8")));
const masterKeys = Object.keys(masterFlat);
const coverageOnly = process.argv.includes("--coverage");

let criticalErrors = 0;
const summary = [];

for (const lang of EXPECTED_LANGUAGES) {
  const filePath = path.join(LOCALES_DIR, `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`ERROR: Missing locale file ${lang}.json`);
    criticalErrors++;
    continue;
  }

  const data = flatten(JSON.parse(fs.readFileSync(filePath, "utf-8")));
  const missing = masterKeys.filter((k) => !(k in data));
  const extra = Object.keys(data).filter((k) => !(k in masterFlat));
  const empty = masterKeys.filter((k) => k in data && !data[k].trim());
  const broken = masterKeys.filter((k) => k in data && BROKEN_PLACEHOLDER_RE.test(data[k]));
  const badVars = masterKeys.filter((k) => {
    if (!(k in data)) return false;
    const exp = new Set(masterFlat[k].match(VAR_RE) || []);
    const act = new Set(data[k].match(VAR_RE) || []);
    for (const v of exp) if (!act.has(v)) return true;
    return false;
  });
  const replacementChars = masterKeys.filter((k) => k in data && data[k].includes("\uFFFD"));
  const badHighlight = masterKeys.filter((k) => {
    if (!(k in data)) return false;
    if (masterFlat[k].includes("<highlight>")) {
      return !data[k].includes("<highlight>") || !data[k].includes("</highlight>");
    }
    return false;
  });
  const untranslated =
    lang === "en-IN"
      ? []
      : masterKeys.filter(
          (k) =>
            k in data &&
            data[k].trim() === masterFlat[k].trim() &&
            !ALLOWLIST_EN.has(masterFlat[k].trim())
        );

  const scriptErrors = [];

  const langCritical =
    missing.length + empty.length + broken.length + badVars.length + replacementChars.length + badHighlight.length + scriptErrors.length;
  criticalErrors += langCritical;

  summary.push({
    lang,
    total: masterKeys.length,
    native: masterKeys.length - untranslated.length,
    missing: missing.length,
    extra: extra.length,
    broken: broken.length,
    badVars: badVars.length,
    untranslated: untranslated.length,
    scriptErrors,
  });

  if (!coverageOnly && (langCritical > 0 || untranslated.length > 0)) {
    console.log(
      `${lang}: missing=${missing.length} empty=${empty.length} broken=${broken.length} badVars=${badVars.length} badHighlight=${badHighlight.length} untranslated=${untranslated.length} ${scriptErrors.join("; ")}`
    );
  }
}

if (coverageOnly) {
  console.table(summary);
} else {
  console.log(`Validated ${EXPECTED_LANGUAGES.length} locales (${masterKeys.length} keys each). Critical errors: ${criticalErrors}`);
}

if (criticalErrors > 0) {
  process.exit(1);
}
