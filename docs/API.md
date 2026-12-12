# API Documentation

## Conventions
Base URL: https://<your-app>.vercel.app
Authentication: none
Versioning: none during the event
Error format: `{ "error": "<plain sentence>" }`
Rate limits: web 6/min and 60/day per IP; source=asi1 40/min and 2000/day

## Endpoint — POST /api/greet
Purpose: Write a greeting card with an open model on Nebius.
Required permission: none
Request body (JSON), all optional but at least one of prompt / to / note / occasion:
```json
{
  "prompt": "Christmas card for Amma from Priya in Tamil, she loves filter coffee",
  "to": "Amma",
  "from": "Priya",
  "occasion": "christmas | newyear | pongal | season",
  "language": "en | ta | hi | te | kn | ml",
  "tone": "warm | funny | poetic | formal",
  "note": "she loves filter coffee",
  "spoken": "en | ta | hi | te | kn | ml (language the request was spoken in, optional)",
  "photo": "URL returned by /api/upload (optional)",
  "source": "web | asi1"
}
```
Success response: 200
```json
{
  "card": { "v": 1, "to": "Amma", "from": "Priya", "occasion": "christmas", "language": "ta",
            "tone": "warm", "theme": "snow", "title": "காப்பியும் கரோலும்",
            "message": "வரி\nவரி", "emoji": "☕" },
  "url": "https://<host>/c.html#<base64url card>",
  "model": "meta-llama/Llama-3.3-70B-Instruct"
}
```
Error responses:
- 400 — nothing to write about
- 405 — not POST
- 429 — rate limited
- 500 — server misconfigured (no key)
- 502 — every model failed
Side effects: one call per model attempt to Nebius; one log line.
Idempotency: none; each call writes a new greeting.
Validation: see SECURITY.md §5.
Tests: tests/greet.test.js.

## Endpoint — POST /api/upload
Purpose: Store a card photo.
Request body: `{ "dataUrl": "data:image/jpeg;base64,..." }` (the browser has already resized it)
Success response: 200 `{ "url": "https://<store>.public.blob.vercel-storage.com/cards/<name>.jpg" }`
Error responses: 400 wrong type or not an image; 405 not POST; 413 too large; 429 rate limited; 500 storage not connected or failed.
Side effects: one file written to Vercel Blob.
Then pass the returned `url` as `photo` to POST /api/greet.

## Endpoint — GET /api/health
Purpose: Check deploy configuration.
Success response: `{ "ok": true, "nebiusKeySet": true, "models": [...] }`
