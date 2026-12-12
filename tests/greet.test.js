import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildMessages, cardUrl, encodeCard, modelList, normalizeInput, parseModelJSON,
  rateLimited, toCard, writeGreeting, hasRequest,
} from "../lib/greet.js";

const reply = (obj, status = 200) =>
  new Response(JSON.stringify({ choices: [{ message: { content: typeof obj === "string" ? obj : JSON.stringify(obj) } }] }), { status });

const good = {
  to: "Amma", from: "Priya", occasion: "christmas", language: "ta", tone: "warm",
  title: "காப்பியும் கரோலும்", message: "இனிய கிறிஸ்துமஸ்!\nஅன்புடன்.", emoji: "☕",
};

test("normalizeInput trims, strips tags and rejects unknown enums", () => {
  const input = normalizeInput({ to: "  <b>Amma</b>\n ", occasion: "diwali", language: "xx", tone: "angry", note: "a".repeat(500) });
  assert.ok(!input.to.includes("<"));
  assert.equal(input.occasion, "");
  assert.equal(input.language, "");
  assert.equal(input.tone, "");
  assert.equal(input.note.length, 240);
  assert.equal(input.source, "web");
});

test("hasRequest needs something to write about", () => {
  assert.equal(hasRequest(normalizeInput({})), false);
  assert.equal(hasRequest(normalizeInput({ prompt: "card for my team" })), true);
});

test("buildMessages includes the user's details", () => {
  const msgs = buildMessages(normalizeInput({ to: "Amma", language: "ta", note: "filter coffee" }));
  assert.equal(msgs[0].role, "system");
  assert.match(msgs[1].content, /To: Amma/);
  assert.match(msgs[1].content, /filter coffee/);
});

test("parseModelJSON handles fences and think blocks", () => {
  const text = "<think>hmm</think>```json\n" + JSON.stringify(good) + "\n```";
  assert.equal(parseModelJSON(text).title, "காப்பியும் கரோலும்");
  assert.throws(() => parseModelJSON("no json here"));
});

test("toCard clamps model output to one language", () => {
  const card = toCard(
    { ...good, to: "அம்மா", occasion: "halloween", language: "fr", message: "<script>x</script>\\nhi", english: "ignored", emoji: "🎄🎄🎄🎄" },
    normalizeInput({ to: "Amma" }),
  );
  assert.equal(card.to, "அம்மா");
  assert.equal(card.occasion, "christmas");
  assert.equal(card.theme, "snow");
  assert.equal(card.language, "en");
  assert.equal(card.english, undefined);
  assert.equal(card.native, undefined);
  assert.ok(!card.message.includes("<"));
  assert.equal(card.message.split("\n").length, 2);
  assert.ok([...card.emoji].length <= 2);
});

test("toCard keeps the user's name if the model drops it, and never invents one", () => {
  assert.equal(toCard({ ...good, to: "" }, normalizeInput({ to: "Amma" })).to, "Amma");
  assert.equal(toCard({ ...good, to: "", from: "" }, normalizeInput({})).from, "");
});

test("the prompt asks for one language only", () => {
  const sys = buildMessages(normalizeInput({ prompt: "x" }))[0].content;
  assert.match(sys, /ONE language/);
  assert.match(sys, /"message": string/);
  assert.doesNotMatch(sys, /"native"/);
});

test("toCard rejects an empty greeting", () => {
  assert.throws(() => toCard({ ...good, message: "" }, normalizeInput({})));
});

test("card links round-trip through base64url", () => {
  const card = toCard(good, normalizeInput({}));
  const url = cardUrl("https://wishwrap.example/", card);
  assert.match(url, /^https:\/\/wishwrap\.example\/c\.html#[A-Za-z0-9_-]+$/);
  const decoded = JSON.parse(Buffer.from(encodeCard(card), "base64url").toString("utf8"));
  assert.equal(decoded.message, card.message);
});

test("writeGreeting falls back when a model is retired or returns junk", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const model = JSON.parse(init.body).model;
    calls.push(model);
    if (model === "a") return new Response("model not found", { status: 404 });
    if (model === "b") return reply("sorry, no json");
    return reply(good);
  };
  const { card, model } = await writeGreeting(normalizeInput({ to: "Amma" }), { apiKey: "k", models: ["a", "b", "c"], fetchImpl });
  assert.deepEqual(calls, ["a", "b", "c"]);
  assert.equal(model, "c");
  assert.equal(card.title, "காப்பியும் கரோலும்");
});

test("writeGreeting stops on server errors and needs a key", async () => {
  const fetchImpl = async () => new Response("boom", { status: 500 });
  await assert.rejects(writeGreeting(normalizeInput({ to: "A" }), { apiKey: "k", models: ["a", "b"], fetchImpl }), /500/);
  await assert.rejects(writeGreeting(normalizeInput({ to: "A" }), { apiKey: "" }), /NEBIUS_API_KEY/);
});

test("modelList reads the env override", () => {
  assert.deepEqual(modelList("x, y"), ["x", "y"]);
  assert.ok(modelList("").length >= 1);
});

test("rateLimited blocks bursts", () => {
  const now = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(rateLimited("ip1", { perMinute: 3, now }), false);
  assert.equal(rateLimited("ip1", { perMinute: 3, now }), true);
  assert.equal(rateLimited("ip1", { perMinute: 3, now: now + 61_000 }), false);
});

test("API handler returns a card and a link (mock Nebius)", async () => {
  process.env.NEBIUS_API_KEY = "k";
  process.env.NEBIUS_MODEL = "m";
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => reply(good);
  try {
    const { default: handler } = await import("../api/greet.js");
    const out = {};
    const res = {
      headers: {}, setHeader(k, v) { this.headers[k] = v; },
      status(c) { out.status = c; return this; }, json(b) { out.body = b; return this; }, end() { return this; },
    };
    await handler({ method: "POST", headers: { host: "wishwrap.test", "x-forwarded-for": "9.9.9.9" }, body: { to: "Amma", language: "ta" } }, res);
    assert.equal(out.status, 200);
    assert.match(out.body.url, /^https:\/\/wishwrap\.test\/c\.html#/);
    await handler({ method: "POST", headers: {}, body: {} }, res);
    assert.equal(out.status, 400);
    await handler({ method: "GET", headers: {} }, res);
    assert.equal(out.status, 405);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("spoken requests carry their language into the prompt", () => {
  const input = normalizeInput({ prompt: "அம்மாவுக்கு ஒரு கிறிஸ்துமஸ் வாழ்த்து", spoken: "ta" });
  assert.equal(input.spoken, "ta");
  const msgs = buildMessages(input);
  assert.match(msgs[1].content, /Tamil/);
  assert.match(msgs[0].content, /Tanglish/);
  assert.equal(normalizeInput({ spoken: "fr" }).spoken, "");
});

test("toCard guards prototype keys and uses localized fallback title", () => {
  const card = toCard(
    { occasion: "toString", language: "ta", title: "", message: "இனிய கிறிஸ்துமஸ் வாழ்த்துகள்!" },
    normalizeInput({ occasion: "constructor", language: "ta" }),
  );
  assert.equal(card.occasion, "christmas");
  assert.equal(card.theme, "snow");
  assert.equal(card.title, "கிறிஸ்துமஸ் வாழ்த்துகள்");
});

test("buildMessages enforces complete native-script translation", () => {
  const msgs = buildMessages(normalizeInput({ prompt: "Christmas card for Amma", language: "ta" }));
  assert.match(msgs[0].content, /COMPLETE TRANSLATION RULE/);
  assert.match(msgs[1].content, /Tamil \(ta\)/);
  assert.match(msgs[1].content, /no untranslated English words/);
});

test("writeGreeting surfaces a clear message on Nebius 402 credit exhaustion", async () => {
  const fetchImpl = async () => new Response('{"error":{"code":"credit_balance_exhausted"}}', { status: 402 });
  await assert.rejects(
    writeGreeting(normalizeInput({ to: "Amma" }), { apiKey: "k", models: ["a"], fetchImpl }),
    (err) => err.status === 502 && /credits are exhausted/i.test(err.userMessage),
  );
});

test("writeGreeting falls back to Gemini when Nebius returns 402", async () => {
  const fetchImpl = async () => new Response('{"error":{"code":"credit_balance_exhausted"}}', { status: 402 });
  const geminiClient = {
    models: {
      generateContent: async () => ({ text: JSON.stringify(good) }),
    },
  };
  const { card, model } = await writeGreeting(normalizeInput({ to: "Amma", language: "ta" }), {
    apiKey: "k",
    models: ["a"],
    fetchImpl,
    geminiClient,
  });
  assert.equal(model, "gemini-4-hydrogen");
  assert.equal(card.language, "ta");
  assert.equal(card.title, "காப்பியும் கரோலும்");
});
