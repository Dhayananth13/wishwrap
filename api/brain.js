// POST /api/brain — the same conversation as the iMessage number, for judges without an iPhone.
// Body: { "text": "...", "previous": "optional last request, for revisions" }
// Returns the exact messages the number would text back.
import { think } from "../lib/brain.js";
import { rateLimited } from "../lib/greet.js";

function baseUrl(request) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL;
  const url = new URL(request.url);
  return `${request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")}://${request.headers.get("x-forwarded-host") || url.host}`;
}

export async function POST(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (rateLimited(`brain:${ip}`, { perMinute: 6, perDay: 60 })) return Response.json({ error: "Too many messages at once. Try again in a minute." }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.slice(0, 600) : "";
  const previous = typeof body.previous === "string" ? body.previous.slice(0, 600) : "";
  if (!text.trim()) return Response.json({ error: "Type a message first." }, { status: 400 });

  const started = Date.now();
  const result = await think({ text, previous, baseUrl: baseUrl(request), apiKey: process.env.NEBIUS_API_KEY, models: process.env.NEBIUS_MODEL });
  return Response.json({
    kind: result.kind,
    messages: result.messages,
    request: result.kind === "request" || result.kind === "revision" ? result.prompt : undefined,
    url: result.url,
    model: result.model,
    latency_ms: Date.now() - started,
  });
}
