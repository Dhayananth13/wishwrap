# Security Guidelines

## 1. Authentication
None. Wishwrap is a public tool; the event requires a link anyone can open without a password.

## 2. Authorization
No roles. There is nothing per-user to protect: no stored data.

## 3. Secrets
- NEBIUS_API_KEY only in Vercel environment variables
- Never in the repo, the agent code, the browser, screenshots or logs
- Rotate in Nebius Token Factory if it ever leaks

## 4. Environment Variables
Public: none
Private: NEBIUS_API_KEY, GEMINI_API_KEY (optional server-side fallback), BLOB_READ_WRITE_TOKEN
Optional: NEBIUS_MODEL (comma-separated model ids), PUBLIC_BASE_URL (forces share-link host)

## 5. API Security
Input validation: server-side in lib/greet.js — strings trimmed, control chars and `<>` removed, length caps (names 40, note 240, prompt 600); enums checked against allow-lists with prototype-safe `Object.hasOwn`.
Output validation: model output is untrusted — every field clamped to allowed values and lengths before it leaves the API.
Host & URL validation: share-link base URLs validate `x-forwarded-proto` (`http`/`https` only) and `host`/`x-forwarded-host` against strict hostname rules via `safeBaseUrl()`.
Rate limiting: per IP, web 6/min and 60/day; agent traffic (source=asi1) 40/min, 2000/day. Best-effort (in-memory, bounded and pruned to prevent unbounded memory growth).
Request & static limits: local server (`dev-server.js`) enforces explicit API and public static-file allow-lists (`index.html`, `c.html`, `/assets/*`, `/.uploads/cards/*`), strict root-directory confinement, request body size limits (2.5 MB for `/api/upload`, 64 KB for other APIs), and `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` headers.
CORS: `*` for POST (no cookies, no credentials).
Prompt injection: the model only produces card text; it has no tools and cannot reach anything. System prompt keeps output family-friendly.

## 6. Data Protection
Sensitive data: names and personal notes typed into the form.
Encryption: HTTPS everywhere (Vercel, Agentverse).
Retention: not stored by Wishwrap. Sent to Nebius (or Gemini fallback when configured) for generation only.
Voice: speech is transcribed by the browser's own speech service (in Chrome this sends audio to Google). Wishwrap never receives audio, only the text the user sees in the box. The mic starts only when the user taps Speak.
Deletion: nothing to delete server-side; links live only where users share them.

## 7. Logging
Never log: API keys, names, notes, prompts, card text.
Log: `{event:"card", source, occasion, language, model}` and error messages without user text.

## 7b. File uploads (photos)
Allowed file types: JPEG, PNG, WebP (declared type must match the file's magic bytes). SVG and anything else rejected.
Maximum size: 1.5 MB after in-browser resizing (≤1280 px).
Validation: server-side in lib/photo.js; rate limit 6/min, 40/day per IP.
Storage: Vercel Blob, public read, unguessable names. EXIF/GPS removed by re-encoding in the browser before upload.
Display: cards render a photo only if its URL matches our Blob store pattern (checked on the server when the card is made and again in the browser when it is opened). Images use `referrerpolicy="no-referrer"`.
Private env: BLOB_READ_WRITE_TOKEN (added automatically when a Blob store is connected in Vercel).

## 7c. Third-party images
Card illustrations load from Google Stitch's image host (lh3.googleusercontent.com) unless local copies are added to /assets/cards/ and `localCardArt` is turned on. Images are requested with `referrerpolicy="no-referrer"`; if the host is unreachable the card falls back to the built-in SVG art.

## 7d. Linq webhook and texting
- Every webhook is verified (Standard Webhooks: HMAC-SHA256 of "{webhook-id}.{webhook-timestamp}.{raw body}" with the base64 key after "whsec_", constant-time compare, 300 s replay window); unsigned or stale → 401.
- Deduped on event_id; our own outbound messages are ignored (echo filter).
- Phone numbers are never stored or logged. The live mirror (GET /api/turns) stores only redacted text (phones, emails and card links removed), latency and model.
- Outside-user telemetry sends only HMAC-SHA256(handle, MS_HASH_SECRET) as u_<24 hex> to Merry Shipmas with X-MS-Ingest-Key.
- Private env: LINQ_API_KEY, LINQ_WEBHOOK_SECRET, MS_INGEST_KEY, MS_HASH_SECRET (MS_PROJECT_ID is not secret). None are sent to the browser.

## 8. Rendering
Card page and preview build the DOM with `textContent` only — never `innerHTML` with card data. Client links validate URL schemes (`http(s):` or `/`) before assignment.

## 9. Security Checklist
- [x] No auth needed (public by design)
- [x] Server-side validation & strict host/static-file allow-lists
- [x] Secrets in env only
- [x] Sensitive data not stored or logged
- [x] Rate limiting & request body size caps enforced
- [x] Photo uploads validated (type, magic bytes, size, rate limit, URL allow-list)
- [x] Errors do not expose details
- [x] Dependencies audited with zero known vulnerabilities
