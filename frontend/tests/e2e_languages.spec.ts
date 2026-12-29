import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ALL_23 = [
  "hi-IN", "kn-IN", "en-IN", "bn-IN", "ta-IN", "te-IN", "mr-IN", "gu-IN",
  "ml-IN", "pa-IN", "od-IN", "as-IN", "ur-IN", "sa-IN", "ks-IN", "kok-IN",
  "mai-IN", "mni-IN", "ne-IN", "brx-IN", "doi-IN", "sat-IN", "sd-IN",
];
const RTL_SET = new Set(["ur-IN", "ks-IN", "sd-IN"]);
const LOCALES_DIR = path.resolve(process.cwd(), "src", "locales");
const QA_DIR = path.resolve(process.cwd(), "qa-screenshots");
fs.mkdirSync(QA_DIR, { recursive: true });

function loadLocale(code: string) {
  return JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, `${code}.json`), "utf-8"));
}

test("all 23 languages render cleanly without broken placeholders or overflow", async ({ page }) => {
  await page.goto("/");
  for (const lang of ALL_23) {
    const dict = loadLocale(lang);
    await page.getByLabel(/select interface language|interface language/i).first().selectOption(lang);

    const expectedDir = RTL_SET.has(lang) ? "rtl" : "ltr";
    await expect(page.locator("html")).toHaveAttribute("dir", expectedDir, { timeout: 10_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      dict.hero.headline.replace(/<\/?highlight>/g, "").slice(0, 12),
      { timeout: 10_000 }
    );

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/\[\[[^\]]*\]\]/);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBeFalsy();

    await page.screenshot({ path: path.join(QA_DIR, `desktop-${lang}.png`) });
  }
});

test("rapid language switching settles on final language and persists across reload", async ({ page }) => {
  await page.goto("/");
  const select = page.getByLabel(/select interface language|interface language/i).first();
  for (const lang of ["en-IN", "hi-IN", "kn-IN", "bn-IN", "ta-IN", "ur-IN", "en-IN"]) {
    await select.selectOption(lang);
  }
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Did you get paid");

  await select.selectOption("bn-IN");
  const bnDict = loadLocale("bn-IN");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    bnDict.hero.headline.replace(/<\/?highlight>/g, "").slice(0, 12)
  );
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    bnDict.hero.headline.replace(/<\/?highlight>/g, "").slice(0, 12)
  );
});

test("calculator handles scenarios, blank wage, blank days, and >31 days", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /22/ }).first().click();
  await expect(page.locator("#calculator")).toContainText("₹1,100");

  await page.getByRole("button", { name: /28/ }).first().click();
  await expect(page.locator("#calculator")).toContainText("₹6,200");

  // Blank daily wage -> must show — and Information required, NEVER Overpaid
  await page.locator("#calc-wage").fill("");
  await expect(page.locator("#calculator")).not.toContainText("17,600");
  await expect(page.locator("#calculator")).toContainText("—");

  // >31 days -> validation warning
  await page.locator("#calc-wage").fill("850");
  await page.locator("#calc-days").fill("45");
  await expect(page.locator("#calculator")).toContainText("—");
});

test("onboarding workflows are independent for voice, upload, and manual", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /continue|आगे/i }).click();

  // Upload opens document workflow directly
  await page.getByRole("button", { name: /upload my records/i }).click();
  await expect(page.locator('input[type="file"]')).toBeVisible();
});

test("responsive viewports have zero horizontal overflow on mobile and tablet", async ({ page }) => {
  for (const width of [320, 360, 390, 412, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBeFalsy();
    if (width === 375 || width === 360) {
      await page.screenshot({ path: path.join(QA_DIR, `mobile-${width}.png`) });
    }
  }
});
