// Audit test suite covering Security, Efficiency, Accessibility, Code Quality, and PRD Alignment.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createAppServer, isAllowedApiName, resolveStaticFile } from "../dev-server.js";
import { LANGUAGES, OCCASIONS, rateLimited, safeBaseUrl, toCard, normalizeInput } from "../lib/greet.js";
import { LABELS, SCRIPT_CLASS } from "../assets/card.js";

// --- 1. Security: Static file confinement & API allowlist ---

test("resolveStaticFile allows only public files and blocks traversal or sensitive files", () => {
  const rootDir = resolve(".");
  assert.ok(resolveStaticFile("/", rootDir)?.endsWith("index.html"));
  assert.ok(resolveStaticFile("/index.html", rootDir)?.endsWith("index.html"));
  assert.ok(resolveStaticFile("/c.html", rootDir)?.endsWith("c.html"));
  assert.ok(resolveStaticFile("/assets/card.js", rootDir)?.endsWith("assets/card.js"));
  assert.ok(resolveStaticFile("/.uploads/cards/photo-1.jpg", rootDir)?.endsWith(".uploads/cards/photo-1.jpg"));

  // Sensitive and internal files must be rejected
  for (const bad of [
    "/.env",
    "/.env.example",
    "/package.json",
    "/dev-server.js",
    "/api/greet.js",
    "/lib/greet.js",
    "/.claude/launch.json",
    "/%2e%2e/package.json",
    "/assets/../../package.json",
    "/assets/.hidden",
    "/.uploads/cards/../secret.txt",
    "/index.html%00.js",
    "/%E0%A4%A", // malformed percent-encoding
  ]) {
    assert.equal(resolveStaticFile(bad, rootDir), null, `expected ${bad} to be blocked`);
  }
});

test("isAllowedApiName restricts API module dispatch to the explicit allowlist", () => {
  for (const ok of ["art", "brain", "greet", "health", "linq", "turns", "upload"]) {
    assert.equal(isAllowedApiName(ok), true);
  }
  for (const bad of ["../dev-server", "../lib/greet", "greet.js", "admin", "", null, "__proto__"]) {
    assert.equal(isAllowedApiName(bad), false, `expected ${String(bad)} to be rejected`);
  }
});

test("safeBaseUrl validates forwarded host and protocol against injection", () => {
  assert.equal(safeBaseUrl({ host: "wishwrap.vercel.app", "x-forwarded-proto": "https" }), "https://wishwrap.vercel.app");
  assert.equal(safeBaseUrl({ "x-forwarded-host": "localhost:3000", "x-forwarded-proto": "http" }), "http://localhost:3000");
  // Rejects non-http(s) protocols and forged/evil host headers
  assert.equal(safeBaseUrl({ host: "evil.com/phish?x=1", "x-forwarded-proto": "javascript" }), "https://wishwrap.vercel.app");
  assert.equal(safeBaseUrl({ "x-forwarded-host": "evil.com@good.com", "x-forwarded-proto": "https" }), "https://wishwrap.vercel.app");
  // Respects valid PUBLIC_BASE_URL and rejects invalid one
  assert.equal(safeBaseUrl({ host: "ignored.local" }, { envBaseUrl: "https://cards.example.com/" }), "https://cards.example.com");
  assert.equal(safeBaseUrl({ host: "cards.local:3000", "x-forwarded-proto": "http" }, { envBaseUrl: "javascript:alert(1)" }), "http://cards.local:3000");
});

test("createAppServer blocks sensitive files, enforces body limits, and sets security headers", async () => {
  const server = createAppServer();
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    // Public page served with security headers
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get("x-content-type-options"), "nosniff");
    assert.equal(home.headers.get("referrer-policy"), "no-referrer");

    // Sensitive files blocked with 404
    for (const path of ["/package.json", "/.env.example", "/dev-server.js", "/lib/greet.js", "/api/../../package.json"]) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status, 404, `expected 404 for ${path}`);
    }

    // Unknown API route blocked with 404
    const badApi = await fetch(`${base}/api/not-a-route`);
    assert.equal(badApi.status, 404);

    // Health endpoint returns 200 and no-store
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("cache-control"), "no-store");
    assert.equal(health.headers.get("x-content-type-options"), "nosniff");

    // Oversized body on standard API returns 413
    const huge = JSON.stringify({ prompt: "a".repeat(80_000) });
    const tooLarge = await fetch(`${base}/api/greet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: huge,
    });
    assert.equal(tooLarge.status, 413);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

// --- 2. Efficiency: Rate limiter memory bounds & prototype safety ---

test("rateLimited stays responsive and prunes stale entries without throwing under many unique keys", () => {
  const now = 1_700_000_000_000;
  for (let i = 0; i < 600; i++) {
    assert.equal(rateLimited(`audit-key-${i}`, { perMinute: 5, perDay: 50, now }), false);
  }
  // Same key still enforces perMinute limit accurately
  const testKey = "audit-burst-key";
  for (let i = 0; i < 3; i++) {
    assert.equal(rateLimited(testKey, { perMinute: 3, perDay: 50, now }), false);
  }
  assert.equal(rateLimited(testKey, { perMinute: 3, perDay: 50, now }), true);
  // After 61 seconds the minute window clears
  assert.equal(rateLimited(testKey, { perMinute: 3, perDay: 50, now: now + 61_000 }), false);
});

test("normalizeInput and toCard handle null, non-objects, and prototype property names safely", () => {
  const clean = normalizeInput({ prompt: "Happy Pongal", occasion: "constructor", language: "toString", tone: "__proto__" });
  assert.equal(clean.occasion, "");
  assert.equal(clean.language, "");
  assert.equal(clean.tone, "");

  const card = toCard({ occasion: "toString", language: "constructor", tone: "valueOf", message: "Warm wishes!" }, clean);
  assert.equal(card.occasion, "christmas");
  assert.equal(card.language, "en");
  assert.equal(card.tone, "warm");
  assert.equal(card.theme, "snow");
});

// --- 3. Accessibility & UX checks on HTML pages ---

test("index.html and c.html include core WCAG accessibility landmarks and keyboard controls", async () => {
  const [indexHtml, cardHtml, styleCss] = await Promise.all([
    readFile(resolve("index.html"), "utf8"),
    readFile(resolve("c.html"), "utf8"),
    readFile(resolve("assets/style.css"), "utf8"),
  ]);

  // Document language, skip link, main landmark, footer landmark
  assert.match(indexHtml, /<html lang="en">/);
  assert.match(indexHtml, /class="skip-link" href="#form"/);
  assert.match(indexHtml, /<main id="main">/);
  assert.match(indexHtml, /<footer class="site-footer">/);
  // Status live region and labeled form
  assert.match(indexHtml, /id="form" aria-labelledby="wish-heading"/);
  assert.match(indexHtml, /id="status" role="status" aria-live="polite" aria-atomic="true"/);
  // No inline styles or blocking prompt/alert dialogs in index.html
  assert.doesNotMatch(indexHtml, /\sstyle="/);
  assert.doesNotMatch(indexHtml, /\bprompt\(/);
  assert.doesNotMatch(indexHtml, /\balert\(/);
  // Visible focus outlines
  assert.match(indexHtml, /:focus-visible/);
  assert.match(cardHtml, /:focus-visible/);
  // c.html manages envelope/card-wrap aria-hidden and reduced motion
  assert.match(cardHtml, /id="card-wrap" aria-live="polite" aria-hidden="true"/);
  assert.match(cardHtml, /prefers-reduced-motion: reduce/);
  assert.match(styleCss, /prefers-reduced-motion: reduce/);
});

// --- 4. Problem Statement Alignment (docs/PRD.md) ---

test("all 6 PRD languages and 4 occasions stay synchronized between server and card renderer", () => {
  const expectedLangs = ["en", "ta", "hi", "te", "kn", "ml"];
  for (const lang of expectedLangs) {
    assert.ok(LANGUAGES[lang], `missing server language ${lang}`);
    assert.ok(LABELS[lang], `missing client card labels for ${lang}`);
    assert.ok(SCRIPT_CLASS[lang], `missing script class for ${lang}`);
    assert.ok(LABELS[lang].christmas && LABELS[lang].newyear && LABELS[lang].pongal && LABELS[lang].season);
  }
  assert.deepEqual(Object.keys(OCCASIONS).sort(), ["christmas", "newyear", "pongal", "season"]);
  assert.equal(OCCASIONS.christmas.theme, "snow");
  assert.equal(OCCASIONS.newyear.theme, "fireworks");
  assert.equal(OCCASIONS.pongal.theme, "kolam");
  assert.equal(OCCASIONS.season.theme, "lights");
});
