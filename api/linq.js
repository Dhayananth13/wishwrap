// POST /api/linq — Linq webhook (message.received). Someone texts the Wishwrap number and gets
// their card back in the thread. Verifies Standard Webhooks signatures (300 s replay guard),
// answers 200 at once and does the work after the response (Linq times out at 10 s and retries).
import { waitUntil } from "@vercel/functions";
import { normalizeEvent, recentMessages, sendText, startTyping, verifyWebhook } from "../lib/linq.js";
import { classify, lastRequest, think } from "../lib/brain.js";
import { recordTurn } from "../lib/mirror.js";
import { reportUser } from "../lib/telemetry.js";

const seen = new Map(); // event_id → time; Linq delivers at least once

function baseUrl(request) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL;
  const url = new URL(request.url);
  return `${request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")}://${request.headers.get("x-forwarded-host") || url.host}`;
}

export async function handleMessage(msg, { base, env = process.env, fetchImpl } = {}) {
  const started = Date.now();
  const apiKey = env.LINQ_API_KEY;
  const opts = { apiKey, fetchImpl };
  const { kind } = classify(msg.text, { isGroup: msg.isGroup });
  if (kind === "ignore") return { kind };

  await recordTurn({ direction: "in", text: msg.text, service: msg.service });
  reportUser(msg.senderHandle, { env, fetchImpl }).catch(() => {});
  if (kind !== "help") startTyping(msg.chatId, opts);

  let previous = "";
  if (kind === "revision") {
    try { previous = lastRequest(await recentMessages(msg.chatId, opts), { isGroup: msg.isGroup }); } catch {}
  }
  const result = await think({ text: msg.text, isGroup: msg.isGroup, previous, baseUrl: base, apiKey: env.NEBIUS_API_KEY, models: env.NEBIUS_MODEL, fetchImpl });

  for (const [i, text] of result.messages.entries()) {
    try {
      await sendText(msg.chatId, text, { ...opts, idempotencyKey: `${msg.messageId || msg.eventId}-${i}` });
    } catch (err) {
      console.error("linq send failed:", err.message);
      break;
    }
  }
  const latencyMs = Date.now() - started;
  for (const text of result.messages) await recordTurn({ direction: "out", text, latencyMs, model: result.model || null });
  console.log(JSON.stringify({ event: "linq_turn", kind: result.kind, ok: !result.error, latency_ms: latencyMs, model: result.model || null, group: msg.isGroup }));
  return { ...result, latencyMs };
}

export async function POST(request) {
  const rawBody = await request.text();
  const headers = Object.fromEntries([...request.headers].map(([k, v]) => [k.toLowerCase(), v]));
  const check = verifyWebhook({ rawBody, headers, secret: process.env.LINQ_WEBHOOK_SECRET });
  if (!check.ok) return Response.json({ error: "invalid signature" }, { status: 401 });

  let event;
  try { event = JSON.parse(rawBody); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const msg = normalizeEvent(event);
  // Only inbound texts; never answer our own messages (echo filter).
  if (!msg || msg.fromMe || !msg.chatId || !msg.text) return Response.json({ ok: true, skipped: true });

  const now = Date.now();
  for (const [id, t] of seen) if (now - t > 3_600_000) seen.delete(id);
  if (msg.eventId && seen.has(msg.eventId)) return Response.json({ ok: true, duplicate: true });
  if (msg.eventId) seen.set(msg.eventId, now);

  if (!process.env.LINQ_API_KEY) {
    console.error("LINQ_API_KEY is not set");
    return Response.json({ ok: true, configured: false });
  }
  waitUntil(handleMessage(msg, { base: baseUrl(request) }).catch((err) => console.error("linq turn failed:", err.message)));
  return Response.json({ ok: true });
}
