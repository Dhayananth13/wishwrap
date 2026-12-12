// Shared greeting logic: used by the web API (api/greet.js) and, through that API, by the Fetch.ai agent.
// Text comes from an open model on Nebius Token Factory (OpenAI-compatible API).

import { isAllowedPhotoUrl } from "./photo.js";

export const NEBIUS_URL = "https://api.tokenfactory.nebius.com/v1/chat/completions";

// Tried in order until one answers. Override with NEBIUS_MODEL (comma-separated) if Nebius retires a model.
export const DEFAULT_MODELS = [
  "meta-llama/Llama-3.3-70B-Instruct",
  "Qwen/Qwen3-235B-A22B-Instruct-2507",
  "openai/gpt-oss-120b",
];

export const LANGUAGES = {
  en: "English",
  ta: "Tamil",
  hi: "Hindi",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
};

export const OCCASIONS = {
  christmas: { label: "Christmas", theme: "snow" },
  newyear: { label: "New Year 2027", theme: "fireworks" },
  pongal: { label: "Pongal / Sankranti", theme: "kolam" },
  season: { label: "Season's greetings", theme: "lights" },
};

export const TONES = ["warm", "funny", "poetic", "formal"];
export const THEMES = ["snow", "fireworks", "kolam", "lights"];

const LIMITS = { name: 40, note: 240, prompt: 600 };

export function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

// Accepts either structured fields (web form) or a free-text request (ASI:One chat).
export function normalizeInput(body = {}) {
  const language = LANGUAGES[body.language] ? body.language : "";
  const occasion = OCCASIONS[body.occasion] ? body.occasion : "";
  const tone = TONES.includes(body.tone) ? body.tone : "";
  return {
    to: clean(body.to, LIMITS.name),
    from: clean(body.from, LIMITS.name),
    note: clean(body.note, LIMITS.note),
    prompt: clean(body.prompt, LIMITS.prompt),
    language,
    occasion,
    tone,
    spoken: LANGUAGES[body.spoken] ? body.spoken : "",
    // Only photos stored by our own upload endpoint; never sent to the model.
    photo: isAllowedPhotoUrl(body.photo) ? body.photo : "",
    source: body.source === "asi1" ? "asi1" : "web",
  };
}

export function hasRequest(input) {
  return Boolean(input.prompt || input.to || input.note || input.occasion);
}

export function buildMessages(input) {
  const langList = Object.entries(LANGUAGES).map(([k, v]) => `${k}=${v}`).join(", ");
  const occList = Object.entries(OCCASIONS).map(([k, v]) => `${k}=${v.label}`).join(", ");

  const system = [
    "You write short festive greeting cards for people in India and around the world.",
    "The request may be typed or spoken and transcribed, in English, Tamil, Hindi, Telugu, Kannada, Malayalam or a mix of them. Understand it in any of these, including romanised forms like Tanglish or Hinglish.",
    "Reply with ONE JSON object and nothing else, with exactly these keys:",
    '{"to": string, "from": string, "occasion": string, "language": string, "tone": string, "title": string, "message": string, "emoji": string}',
    `- occasion: one of ${occList}. Default christmas.`,
    `- language: the ONE language the whole card is written in, one of ${langList}. If the request names a language, use it. Otherwise use the language the request is spoken or written in. Otherwise en.`,
    `- tone: one of ${TONES.join(", ")}. Default warm.`,
    "- to / from: the names given, written in the card's script (e.g. Amma -> அம்மா for a Tamil card, Priya -> प्रिया for Hindi; English letters for an English card). If no name is given use an empty string. Never invent names.",
    "- title: 2 to 6 words, like a card headline, in the card's language and its own script.",
    "- message: the greeting, 2 to 4 short lines separated by \\n, at most 55 words, written naturally in the card's language and its own script (Tamil script for ta, Devanagari for hi, and so on). Personal and specific if details are given. Use only this one language; do not add an English translation.",
    "- emoji: exactly one fitting emoji.",
    "Keep every card kind and family-friendly. If the request asks for something insulting, hateful, sexual or harmful, write a kind, neutral greeting instead.",
    "Do not mention that you are an AI. Do not add any text outside the JSON.",
  ].join("\n");

  const parts = [];
  if (input.prompt) parts.push(`Request: ${input.prompt}`);
  if (input.to) parts.push(`To: ${input.to}`);
  if (input.from) parts.push(`From: ${input.from}`);
  if (input.occasion) parts.push(`Occasion: ${input.occasion}`);
  if (input.language) parts.push(`Card language: ${input.language}`);
  if (input.tone) parts.push(`Tone: ${input.tone}`);
  if (input.note) parts.push(`Personal details to weave in: ${input.note}`);
  if (input.spoken) parts.push(`The request was spoken in ${LANGUAGES[input.spoken]}.`);

  return [
    { role: "system", content: system },
    { role: "user", content: parts.join("\n") || "A warm Christmas card." },
  ];
}

export function parseModelJSON(text) {
  if (typeof text !== "string") throw new Error("Empty model reply");
  const stripped = text.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```(?:json)?/gi, "");
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON in model reply");
  return JSON.parse(stripped.slice(start, end + 1));
}

function cleanLines(value, maxChars) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\\n/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[<>]/g, "").trim())
    .filter(Boolean)
    .slice(0, 5)
    .join("\n")
    .slice(0, maxChars);
}

// Model output is untrusted: clamp every field to known values and sizes.
export function toCard(raw, input) {
  const occasion = OCCASIONS[input.occasion] ? input.occasion : OCCASIONS[raw.occasion] ? raw.occasion : "christmas";
  const language = LANGUAGES[input.language] ? input.language : LANGUAGES[raw.language] ? raw.language : "en";
  const tone = TONES.includes(input.tone) ? input.tone : TONES.includes(raw.tone) ? raw.tone : "warm";
  const message = cleanLines(raw.message, 600);
  if (!message) throw new Error("Model reply had no greeting");
  const emoji = typeof raw.emoji === "string" ? [...raw.emoji.trim()].slice(0, 2).join("") : "";
  return {
    v: 1,
    // The model writes names in the card's script; fall back to what the user typed.
    to: (input.to || raw.to) ? clean(raw.to, LIMITS.name) || input.to : "",
    from: (input.from || raw.from) ? clean(raw.from, LIMITS.name) || input.from : "",
    occasion,
    language,
    tone,
    theme: OCCASIONS[occasion].theme,
    title: clean(raw.title, 80) || OCCASIONS[occasion].label,
    message,
    emoji: emoji || "✨",
    ...(input.photo ? { photo: input.photo } : {}),
  };
}

export function encodeCard(card) {
  return Buffer.from(JSON.stringify(card), "utf8").toString("base64url");
}

export function cardUrl(baseUrl, card) {
  return `${baseUrl.replace(/\/$/, "")}/c.html#${encodeCard(card)}`;
}

export function modelList(envValue) {
  const fromEnv = (envValue || "").split(",").map((s) => s.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

// Calls Nebius, moving to the next model when one is missing or retired.
export async function writeGreeting(input, { apiKey, models = DEFAULT_MODELS, fetchImpl = fetch, timeoutMs = 25000 } = {}) {
  if (!apiKey) throw Object.assign(new Error("NEBIUS_API_KEY is not set"), { status: 500 });
  const messages = buildMessages(input);
  let lastError;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(NEBIUS_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, temperature: 0.85, max_tokens: 900 }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        lastError = new Error(`Nebius ${res.status} for ${model}: ${detail}`);
        // 404 / 400 / 422 usually mean the model id is unknown or retired: try the next one.
        if ([400, 404, 422].includes(res.status)) continue;
        throw Object.assign(lastError, { status: 502 });
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      const card = toCard(parseModelJSON(text), input);
      return { card, model };
    } catch (err) {
      lastError = err;
      if (err.status === 502) throw err;
      // Bad JSON or a timeout: give the next model a chance.
    } finally {
      clearTimeout(timer);
    }
  }
  throw Object.assign(lastError || new Error("No model answered"), { status: 502 });
}

// Best-effort limiter. Serverless instances are short-lived, so this only blunts bursts.
const hits = new Map();
export function rateLimited(key, { perMinute = 6, perDay = 60, now = Date.now() } = {}) {
  const list = (hits.get(key) || []).filter((t) => now - t < 86_400_000);
  const lastMinute = list.filter((t) => now - t < 60_000).length;
  if (lastMinute >= perMinute || list.length >= perDay) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}
