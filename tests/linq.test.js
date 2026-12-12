import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeEvent, signForTest, verifyWebhook } from "../lib/linq.js";
import { BUSY, WELCOME, classify, lastRequest, think } from "../lib/brain.js";
import { median, redact, recentTurns } from "../lib/mirror.js";
import { hashPerson, reportUser } from "../lib/telemetry.js";

const SECRET = "whsec_" + Buffer.from("test-signing-key-123456").toString("base64");
const card = { to: "அம்மா", from: "ப்ரியா", occasion: "christmas", language: "ta", tone: "warm", title: "காப்பியும் கரோலும்", message: "இனிய கிறிஸ்துமஸ்!\nஅன்புடன்.", emoji: "☕" };
const nebiusOk = async (url) => {
  if (String(url).includes("tokenfactory")) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(card) } }] }));
  throw new Error("unexpected " + url);
};

const v2026 = (over = {}) => ({
  event_type: "message.received", event_id: "evt_1",
  data: { chat: { id: "chat_1", is_group: false }, id: "msg_1", direction: "inbound", sender_handle: { handle: "+14155550123", is_me: false }, parts: [{ type: "text", value: "START" }], service: "iMessage", ...over },
});

test("webhook signatures: valid, tampered, stale, unsigned, several signatures", () => {
  const rawBody = JSON.stringify(v2026());
  const ts = "1765500000";
  const sig = signForTest({ id: "msg_x", ts, rawBody, secret: SECRET });
  const headers = { "webhook-id": "msg_x", "webhook-timestamp": ts, "webhook-signature": sig };
  assert.equal(verifyWebhook({ rawBody, headers, secret: SECRET, now: 1765500100 }).ok, true);
  assert.equal(verifyWebhook({ rawBody: rawBody + " ", headers, secret: SECRET, now: 1765500100 }).reason, "bad_signature");
  assert.equal(verifyWebhook({ rawBody, headers, secret: SECRET, now: 1765500000 + 301 }).reason, "stale");
  assert.equal(verifyWebhook({ rawBody, headers: {}, secret: SECRET, now: 1765500100 }).reason, "missing_headers");
  assert.equal(verifyWebhook({ rawBody, headers, secret: "", now: 1765500100 }).reason, "no_secret");
  const multi = { ...headers, "webhook-signature": `v1,AAAA ${sig}` };
  assert.equal(verifyWebhook({ rawBody, headers: multi, secret: SECRET, now: 1765500100 }).ok, true);
});

test("both Linq payload versions normalise the same way", () => {
  const a = normalizeEvent(v2026());
  assert.deepEqual([a.chatId, a.isGroup, a.fromMe, a.senderHandle, a.text, a.eventId], ["chat_1", false, false, "+14155550123", "START", "evt_1"]);
  const b = normalizeEvent({ event_type: "message.received", event_id: "evt_2", data: { chat_id: "chat_2", is_group: true, is_from_me: false, from: "+919876543210", message: { id: "m2", parts: [{ type: "text", value: "Wishwrap, card for all" }] } } });
  assert.deepEqual([b.chatId, b.isGroup, b.fromMe, b.senderHandle, b.text], ["chat_2", true, false, "+919876543210", "Wishwrap, card for all"]);
  assert.equal(normalizeEvent(v2026({ direction: "outbound" })).fromMe, true);
  assert.equal(normalizeEvent({ event_type: "message.read", data: {} }), null);
});

test("classify: START, revisions, requests, and group chats only when named", () => {
  assert.equal(classify("START").kind, "help");
  assert.equal(classify("Vanakkam!").kind, "help");
  assert.equal(classify("now in Hindi").kind, "revision");
  assert.equal(classify("make it funnier").kind, "revision");
  assert.equal(classify("Pongal card for Paati from Priya in Tamil").kind, "request");
  assert.equal(classify("dinner at 8?", { isGroup: true }).kind, "ignore");
  assert.deepEqual(classify("Wishwrap, New Year card for everyone", { isGroup: true }), { kind: "request", text: "New Year card for everyone" });
});

test("a request becomes 2 messages: the card text first, the link second", async () => {
  const r = await think({ text: "Christmas card for Amma from Priya in Tamil", baseUrl: "https://wishwrap.test", apiKey: "k", models: "m1", fetchImpl: nebiusOk });
  assert.equal(r.messages.length, 2);
  assert.doesNotMatch(r.messages[0], /https?:\/\//);
  assert.match(r.messages[0], /அன்புள்ள அம்மா/);
  assert.match(r.messages[1], /https:\/\/wishwrap\.test\/c\.html#/);
  assert.equal(r.card.language, "ta");
});

test("help, busy and revisions", async () => {
  assert.deepEqual((await think({ text: "hi", baseUrl: "x" })).messages, WELCOME);
  const fail = await think({ text: "card for Amma", baseUrl: "x", apiKey: "k", models: "m1", fetchImpl: async () => new Response("no", { status: 500 }) });
  assert.deepEqual(fail.messages, [BUSY]);
  assert.match((await think({ text: "now in Hindi", baseUrl: "x" })).messages[0], /who the card is for/);
  let sent = "";
  const capture = async (url, init) => { sent = JSON.parse(init.body).messages[1].content; return nebiusOk(url); };
  await think({ text: "now in Hindi", previous: "card for Amma from Priya", baseUrl: "x", apiKey: "k", models: "m1", fetchImpl: capture });
  assert.match(sent, /card for Amma from Priya\s+Revision request: now in Hindi/);
});

test("lastRequest finds the sender's last real request, newest first", () => {
  const msgs = [
    { fromMe: false, text: "now in Hindi" },
    { fromMe: true, text: "🎴 Your animated card…" },
    { fromMe: false, text: "Christmas card for Amma from Priya" },
    { fromMe: false, text: "START" },
  ];
  assert.equal(lastRequest(msgs), "Christmas card for Amma from Priya");
});

test("mirror redacts phones, emails and card links", async () => {
  const out = redact("call +91 98765 43210 or priya@example.com — https://wishwrap.vercel.app/c.html#eyJ2Ijox");
  assert.doesNotMatch(out, /98765|example\.com|eyJ2/);
  assert.match(out, /\[phone\].*\[email\].*\[card link\]/);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([]), null);
  assert.ok(Array.isArray(await recentTurns(5)));
});

test("telemetry hashes the sender and never sends the number", async () => {
  const h = hashPerson("+14155550123", "salt");
  assert.match(h, /^u_[0-9a-f]{24}$/);
  assert.equal(hashPerson(" +14155550123 ", "salt"), h);
  assert.equal((await reportUser("+1415", { env: {} })).reason, "not_configured");
  let call;
  const env = { MS_INGEST_KEY: "ik", MS_PROJECT_ID: "wishwarp", MS_HASH_SECRET: "salt" };
  await reportUser("+14155550123", { env, fetchImpl: async (url, init) => { call = { url, init }; return new Response("{}"); } });
  assert.equal(call.url, "https://app.merryshipmas.com/api/v1/public/users");
  assert.equal(call.init.headers["X-MS-Ingest-Key"], "ik");
  assert.deepEqual(JSON.parse(call.init.body), { project_id: "wishwarp", channel: "linq", hashed_person_id: h });
  assert.doesNotMatch(call.init.body, /4155550123/);
});

test("webhook endpoint: rejects unsigned, skips our own messages, accepts a signed text", async () => {
  process.env.LINQ_WEBHOOK_SECRET = SECRET;
  delete process.env.LINQ_API_KEY;
  const { POST } = await import("../api/linq.js");
  const req = (event, signed = true) => {
    const rawBody = JSON.stringify(event);
    const ts = String(Math.floor(Date.now() / 1000));
    const headers = { "content-type": "application/json" };
    if (signed) Object.assign(headers, { "webhook-id": "w1", "webhook-timestamp": ts, "webhook-signature": signForTest({ id: "w1", ts, rawBody, secret: SECRET }) });
    return new Request("https://wishwrap.test/api/linq", { method: "POST", headers, body: rawBody });
  };
  assert.equal((await POST(req(v2026(), false))).status, 401);
  assert.equal((await (await POST(req(v2026({ direction: "outbound" })))).json()).skipped, true);
  const ok = await POST(req({ ...v2026(), event_id: "evt_new" }));
  assert.equal(ok.status, 200);
  assert.equal((await (await POST(req({ ...v2026(), event_id: "evt_new" }))).json()).duplicate, true);
});

test("a full turn: typing, then 2 replies to the right chat with idempotency keys", async () => {
  const { handleMessage } = await import("../api/linq.js");
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (String(url).includes("tokenfactory")) return nebiusOk(url);
    return new Response(init.method === "POST" && String(url).endsWith("/typing") ? null : "{}", { status: String(url).endsWith("/typing") ? 204 : 200 });
  };
  const env = { LINQ_API_KEY: "lk", NEBIUS_API_KEY: "nk", NEBIUS_MODEL: "m1" };
  const r = await handleMessage({ chatId: "chat_9", text: "Christmas card for Amma from Priya in Tamil", isGroup: false, messageId: "msg_9", senderHandle: "+14155550123" }, { base: "https://wishwrap.test", env, fetchImpl });
  const linq = calls.filter((c) => c.url.includes("api.linqapp.com"));
  assert.match(linq[0].url, /\/chats\/chat_9\/typing$/);
  const sends = linq.filter((c) => c.url.endsWith("/chats/chat_9/messages"));
  assert.equal(sends.length, 2);
  assert.deepEqual(sends.map((s) => s.body.message.idempotency_key), ["msg_9-0", "msg_9-1"]);
  assert.match(sends[1].body.message.parts[0].value, /c\.html#/);
  assert.ok(r.latencyMs >= 0);
});

test("web brain tester answers like the number", async () => {
  process.env.NEBIUS_API_KEY = "k";
  process.env.NEBIUS_MODEL = "m1";
  const real = globalThis.fetch;
  globalThis.fetch = nebiusOk;
  try {
    const { POST } = await import("../api/brain.js");
    const res = await POST(new Request("https://wishwrap.test/api/brain", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "7.7.7.7" }, body: JSON.stringify({ text: "Christmas card for Amma in Tamil" }) }));
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.messages.length, 2);
    assert.equal(body.request, "Christmas card for Amma in Tamil");
    const empty = await POST(new Request("https://wishwrap.test/api/brain", { method: "POST", headers: { "x-forwarded-for": "7.7.7.8" }, body: "{}" }));
    assert.equal(empty.status, 400);
  } finally {
    globalThis.fetch = real;
  }
});
