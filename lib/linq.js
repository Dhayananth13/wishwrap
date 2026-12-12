// Linq (iMessage / RCS / SMS) helpers: webhook verification, payload normalisation, sending.
// Docs: https://docs.linqapp.com/channel/imessage/llms.txt
import { createHmac, timingSafeEqual } from "node:crypto";

export const LINQ_API = "https://api.linqapp.com/api/partner/v3";
export const REPLAY_WINDOW_S = 300;

// Standard Webhooks: HMAC-SHA256 over "{webhook-id}.{webhook-timestamp}.{raw body}" with the
// base64-decoded part of the whsec_ secret; header "webhook-signature" holds "v1,<base64>" values.
export function verifyWebhook({ rawBody, headers, secret, now = Math.floor(Date.now() / 1000) }) {
  if (!secret) return { ok: false, reason: "no_secret" };
  const id = headers["webhook-id"];
  const ts = headers["webhook-timestamp"];
  const sigHeader = headers["webhook-signature"];
  if (!id || !ts || !sigHeader) return { ok: false, reason: "missing_headers" };
  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum) || Math.abs(now - tsNum) > REPLAY_WINDOW_S) return { ok: false, reason: "stale" };

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${rawBody}`).digest();
  const match = String(sigHeader).split(" ").some((entry) => {
    const [version, value] = entry.split(",");
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  return match ? { ok: true } : { ok: false, reason: "bad_signature" };
}

export function signForTest({ id, ts, rawBody, secret }) {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  return `v1,${createHmac("sha256", key).update(`${id}.${ts}.${rawBody}`).digest("base64")}`;
}

// Both payload versions (2026-02-03 and 2025-01-01) reduced to what Wishwrap needs.
export function normalizeEvent(event) {
  if (!event || event.event_type !== "message.received" || !event.data) return null;
  const d = event.data;
  const v2026 = Boolean(d.chat || d.sender_handle || d.direction);
  const parts = (v2026 ? d.parts : d.message?.parts) || [];
  const text = parts.filter((p) => p && p.type === "text" && typeof p.value === "string").map((p) => p.value).join("\n").trim();
  const sender = v2026 ? d.sender_handle : d.from_handle;
  return {
    eventId: event.event_id || "",
    chatId: v2026 ? d.chat?.id : d.chat_id,
    isGroup: Boolean(v2026 ? d.chat?.is_group : d.is_group),
    messageId: v2026 ? d.id : d.message?.id,
    fromMe: Boolean(v2026 ? (d.direction && d.direction !== "inbound") || sender?.is_me : d.is_from_me || sender?.is_me),
    senderHandle: sender?.handle || d.from || "",
    service: d.service || sender?.service || "",
    text,
  };
}

async function linqFetch(path, { method = "GET", body, apiKey, timeoutMs = 3500, fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${LINQ_API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok && res.status !== 204) throw new Error(`Linq ${method} ${path.split("/").slice(0, 3).join("/")} → ${res.status}`);
    return res.status === 204 ? null : res.json().catch(() => null);
  } finally {
    clearTimeout(timer);
  }
}

export function sendText(chatId, text, opts) {
  return linqFetch(`/chats/${encodeURIComponent(chatId)}/messages`, {
    ...opts,
    method: "POST",
    body: { message: { parts: [{ type: "text", value: text }], ...(opts?.idempotencyKey ? { idempotency_key: opts.idempotencyKey } : {}) } },
  });
}

export function startTyping(chatId, opts) {
  return linqFetch(`/chats/${encodeURIComponent(chatId)}/typing`, { ...opts, method: "POST" }).catch(() => null);
}

// Recent messages in a chat, newest first (the API does not document its order, so we sort).
export async function recentMessages(chatId, opts) {
  const data = await linqFetch(`/chats/${encodeURIComponent(chatId)}/messages?limit=20`, opts);
  const list = Array.isArray(data?.messages) ? data.messages : [];
  return list
    .map((m) => ({
      fromMe: Boolean(m.is_from_me || m.from_handle?.is_me),
      handle: m.from_handle?.handle || m.from || "",
      at: Date.parse(m.created_at || m.sent_at || 0) || 0,
      text: (m.parts || []).filter((p) => p?.type === "text").map((p) => p.value).join("\n").trim(),
    }))
    .sort((a, b) => b.at - a.at);
}
