// POST /api/brain — the same conversation as the iMessage number, for judges without an iPhone.
// Body: { "text": "...", "previous": "optional last request, for revisions" }
// Returns the exact messages the number would text back.
import { think } from "../lib/brain.js";
import { rateLimited, safeBaseUrl } from "../lib/greet.js";

const HEADERS = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };

export async function POST(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (rateLimited(`brain:${ip}`, { perMinute: 6, perDay: 60 })) return Response.json({ error: "Too many messages at once. Try again in a minute." }, { status: 429, headers: HEADERS });

  const body = await request.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.slice(0, 600) : "";
  const previous = typeof body.previous === "string" ? body.previous.slice(0, 600) : "";
  if (!text.trim()) return Response.json({ error: "Type a message first." }, { status: 400, headers: HEADERS });

  const started = Date.now();
  const url = new URL(request.url);
  const base = safeBaseUrl(request.headers, { fallback: url.origin });
  const result = await think({ text, previous, baseUrl: base, apiKey: process.env.NEBIUS_API_KEY, geminiApiKey: process.env.GEMINI_API_KEY, models: process.env.NEBIUS_MODEL });
  return Response.json({
    kind: result.kind,
    messages: result.messages,
    request: result.kind === "request" || result.kind === "revision" ? result.prompt : undefined,
    url: result.url,
    model: result.model,
    latency_ms: Date.now() - started,
  }, { headers: HEADERS });
}
