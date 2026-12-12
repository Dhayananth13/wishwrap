// Shared greeting logic: used by the web API (api/greet.js) and, through that API, by the Fetch.ai agent.
// Text comes from an open model on Nebius Token Factory (OpenAI-compatible API).

import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { isAllowedPhotoUrl } from "./photo.js";

export const NEBIUS_URL = "https://api.tokenfactory.nebius.com/v1/chat/completions";
export const GEMINI_FALLBACK_MODEL = "gemini-4-hydrogen";

// Tried in order until one answers. Override with NEBIUS_MODEL (comma-separated) if Nebius retires a model.
export const DEFAULT_MODELS = [
  "Qwen/Qwen3-30B-A3B-Instruct-2507",
  "google/gemma-3-27b-it",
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

const LANGUAGE_SCRIPTS = {
  en: "English",
  ta: "Tamil script (தமிழ்)",
  hi: "Devanagari script (हिन्दी)",
  te: "Telugu script (తెలుగు)",
  kn: "Kannada script (ಕನ್ನಡ)",
  ml: "Malayalam script (മലയാളം)",
};

export const OCCASIONS = {
  christmas: { label: "Christmas", theme: "snow" },
  newyear: { label: "New Year 2027", theme: "fireworks" },
  pongal: { label: "Pongal / Sankranti", theme: "kolam" },
  season: { label: "Season's greetings", theme: "lights" },
};

const LOCALIZED_TITLES = {
  en: { christmas: "Christmas", newyear: "New Year 2027", pongal: "Pongal", season: "Season's greetings" },
  ta: { christmas: "கிறிஸ்துமஸ் வாழ்த்துகள்", newyear: "புத்தாண்டு 2027", pongal: "இனிய பொங்கல்", season: "பண்டிகை வாழ்த்துகள்" },
  hi: { christmas: "क्रिसमस की शुभकामनाएँ", newyear: "नया साल 2027", pongal: "संक्रांति की शुभकामनाएँ", season: "त्योहार की शुभकामनाएँ" },
  te: { christmas: "క్రిస్మస్ శుభాకాంక్షలు", newyear: "నూతన సంవత్సరం 2027", pongal: "సంక్రాంతి శుభాకాంక్షలు", season: "పండుగ శుభాకాంక్షలు" },
  kn: { christmas: "ಕ್ರಿಸ್ಮಸ್ ಶುಭಾಶಯಗಳು", newyear: "ಹೊಸ ವರ್ಷ 2027", pongal: "ಸಂಕ್ರಾಂತಿ ಶುಭಾಶಯಗಳು", season: "ಹಬ್ಬದ ಶುಭಾಶಯಗಳು" },
  ml: { christmas: "ക്രിസ്മസ് ആശംസകൾ", newyear: "പുതുവത്സരം 2027", pongal: "പൊങ്കൽ ആശംസകൾ", season: "ഉത്സവ ആശംസകൾ" },
};

export const TONES = ["warm", "funny", "poetic", "formal"];
export const THEMES = ["snow", "fireworks", "kolam", "lights"];

const LIMITS = { name: 40, note: 240, prompt: 600 };

const hasKey = (obj, key) => typeof key === "string" && Object.hasOwn(obj, key);

export function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

// Accepts either structured fields (web form) or a free-text request (ASI:One chat).
export function normalizeInput(body = {}) {
  const safe = body && typeof body === "object" ? body : {};
  const language = hasKey(LANGUAGES, safe.language) ? safe.language : "";
  const occasion = hasKey(OCCASIONS, safe.occasion) ? safe.occasion : "";
  const tone = TONES.includes(safe.tone) ? safe.tone : "";
  return {
    to: clean(safe.to, LIMITS.name),
    from: clean(safe.from, LIMITS.name),
    note: clean(safe.note, LIMITS.note),
    prompt: clean(safe.prompt, LIMITS.prompt),
    language,
    occasion,
    tone,
    spoken: hasKey(LANGUAGES, safe.spoken) ? safe.spoken : "",
    // Only photos and generated card art stored by our own endpoints; never sent to the text model.
    photo: isAllowedPhotoUrl(safe.photo) ? safe.photo : "",
    art: isAllowedPhotoUrl(safe.art) ? safe.art : "",
    source: safe.source === "asi1" ? "asi1" : "web",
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
    `- language: the ONE language the whole card is written in, one of ${langList}. If a Card language is explicitly provided, you MUST use it. Otherwise if the request names a language, use it. Otherwise use the language the request is spoken or written in. Otherwise en.`,
    `- tone: one of ${TONES.join(", ")}. Default warm.`,
    "- COMPLETE TRANSLATION RULE: Every single text field on the card (to, from, title, and every word of message) MUST be written 100% in the card's chosen language and its own native script. Never leave English words, English festival names (like Merry Christmas / Happy New Year / Happy Pongal), or Latin-script names/details inside a non-English card — translate or transliterate everything naturally into the target script.",
    "- to / from: the names given, written completely in the card's script (e.g. Amma -> அம்மா for Tamil, Priya -> प्रिया for Hindi, Paati -> పాటీ for Telugu; English letters only for an English card). If no name is given use an empty string. Never invent names.",
    "- title: 2 to 6 words, like a card headline, written 100% in the card's language and its own script.",
    "- message: the greeting, 2 to 4 short lines separated by \\n, at most 55 words, written naturally and completely in the card's language and its own script (Tamil script for ta, Devanagari for hi, Telugu script for te, Kannada script for kn, Malayalam script for ml). Personal and specific if details are given. Use only this one language; do not add an English translation or leave untranslated English words.",
    "- emoji: exactly one fitting emoji.",
    "Keep every card kind and family-friendly. If the request asks for something insulting, hateful, sexual or harmful, write a kind, neutral greeting instead.",
    "Do not mention that you are an AI. Do not add any text outside the JSON.",
  ].join("\n");

  const parts = [];
  if (input.prompt) parts.push(`Request: ${input.prompt}`);
  if (input.to) parts.push(`To: ${input.to}`);
  if (input.from) parts.push(`From: ${input.from}`);
  if (input.occasion) parts.push(`Occasion: ${input.occasion} (${OCCASIONS[input.occasion].label})`);
  if (input.language) {
    parts.push(`Card language: ${LANGUAGES[input.language]} (${input.language}) — write EVERY field (to, from, title, and message) 100% in ${LANGUAGE_SCRIPTS[input.language]} with no untranslated English words.`);
  }
  if (input.tone) parts.push(`Tone: ${input.tone}`);
  if (input.note) parts.push(`Personal details to weave in: ${input.note}`);
  if (input.spoken) {
    parts.push(`The request was spoken or selected in ${LANGUAGES[input.spoken]} (${input.spoken}). Unless the request asks for another language, write the entire card (to, from, title, message) completely in ${LANGUAGE_SCRIPTS[input.spoken]}.`);
  }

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
export function toCard(raw, input = {}) {
  const safeRaw = raw && typeof raw === "object" ? raw : {};
  const safeInput = input && typeof input === "object" ? input : {};
  const occasion = hasKey(OCCASIONS, safeInput.occasion)
    ? safeInput.occasion
    : hasKey(OCCASIONS, safeRaw.occasion)
      ? safeRaw.occasion
      : "christmas";
  const language = hasKey(LANGUAGES, safeInput.language)
    ? safeInput.language
    : hasKey(LANGUAGES, safeRaw.language)
      ? safeRaw.language
      : "en";
  const tone = TONES.includes(safeInput.tone)
    ? safeInput.tone
    : TONES.includes(safeRaw.tone)
      ? safeRaw.tone
      : "warm";
  const message = cleanLines(safeRaw.message, 600);
  if (!message) throw new Error("Model reply had no greeting");
  const emoji = typeof safeRaw.emoji === "string" ? [...safeRaw.emoji.trim()].slice(0, 2).join("") : "";
  const occInfo = OCCASIONS[occasion] || OCCASIONS.christmas;
  const fallbackTitle = LOCALIZED_TITLES[language]?.[occasion] || occInfo.label;
  return {
    v: 1,
    // The model writes names in the card's script; fall back to what the user typed.
    to: (safeInput.to || safeRaw.to) ? clean(safeRaw.to, LIMITS.name) || safeInput.to || "" : "",
    from: (safeInput.from || safeRaw.from) ? clean(safeRaw.from, LIMITS.name) || safeInput.from || "" : "",
    occasion,
    language,
    tone,
    theme: occInfo.theme,
    title: clean(safeRaw.title, 80) || fallbackTitle,
    message,
    emoji: emoji || "✨",
    ...(safeInput.photo ? { photo: safeInput.photo } : {}),
    ...(safeInput.art ? { art: safeInput.art } : {}),
  };
}

export function encodeCard(card) {
  return Buffer.from(JSON.stringify(card), "utf8").toString("base64url");
}

export function cardUrl(baseUrl, card) {
  return `${baseUrl.replace(/\/$/, "")}/c.html#${encodeCard(card)}`;
}

// Validates Host / X-Forwarded-* headers so injected schemes or paths cannot poison share URLs.
const SAFE_HOST = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;
export function safeBaseUrl(headers, { envBaseUrl = process.env.PUBLIC_BASE_URL, fallback = "https://wishwrap.vercel.app" } = {}) {
  if (envBaseUrl && /^https?:\/\/[a-zA-Z0-9.-]+(?::\d{1,5})?(?:\/.*)?$/.test(envBaseUrl.trim())) {
    return envBaseUrl.trim().replace(/\/$/, "");
  }
  const get = (name) => {
    if (!headers) return "";
    if (typeof headers.get === "function") return String(headers.get(name) || "");
    return String(headers[name] || headers[name.toLowerCase()] || "");
  };
  const rawProto = get("x-forwarded-proto").split(",")[0].trim().toLowerCase();
  const proto = rawProto === "http" ? "http" : "https";
  const candidateHost = (get("x-forwarded-host") || get("host")).split(",")[0].trim();
  if (SAFE_HOST.test(candidateHost)) return `${proto}://${candidateHost}`;
  return fallback.replace(/\/$/, "");
}

export function modelList(envValue) {
  const fromEnv = (envValue || "").split(",").map((s) => s.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

const CARD_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    to: { type: Type.STRING },
    from: { type: Type.STRING },
    occasion: { type: Type.STRING },
    language: { type: Type.STRING },
    tone: { type: Type.STRING },
    title: { type: Type.STRING },
    message: { type: Type.STRING },
    emoji: { type: Type.STRING },
  },
  required: ["to", "from", "occasion", "language", "tone", "title", "message", "emoji"],
};

let cachedGeminiKey = "";
let cachedGeminiClient = null;
function getGeminiClient(apiKey) {
  const trimmed = apiKey.trim();
  if (cachedGeminiClient && cachedGeminiKey === trimmed) return cachedGeminiClient;
  cachedGeminiKey = trimmed;
  cachedGeminiClient = new GoogleGenAI({
    apiKey: trimmed,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return cachedGeminiClient;
}

async function writeWithGemini(input, messages, { geminiApiKey, geminiClient } = {}) {
  const ai = geminiClient || getGeminiClient(geminiApiKey);
  const response = await ai.models.generateContent({
    model: GEMINI_FALLBACK_MODEL,
    contents: messages[1].content,
    config: {
      systemInstruction: messages[0].content,
      responseMimeType: "application/json",
      responseSchema: CARD_RESPONSE_SCHEMA,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
  const card = toCard(parseModelJSON(response.text || ""), input);
  return { card, model: GEMINI_FALLBACK_MODEL };
}

const isRealGeminiKey = (key) => typeof key === "string" && Boolean(key.trim()) && key.trim() !== "MY_GEMINI_API_KEY";

// Calls Nebius, moving to the next model when one is missing or retired, and falls back to Gemini if configured.
export async function writeGreeting(input, { apiKey, geminiApiKey, geminiClient, models = DEFAULT_MODELS, fetchImpl = fetch, timeoutMs = 25000 } = {}) {
  const hasGemini = Boolean(isRealGeminiKey(geminiApiKey) || geminiClient);
  if (!apiKey && !hasGemini) throw Object.assign(new Error("NEBIUS_API_KEY is not set"), { status: 500 });
  const messages = buildMessages(input);
  let lastError;
  let creditError;

  if (apiKey) {
    for (const model of models) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchImpl(NEBIUS_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey.trim()}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model, messages, temperature: 0.75, max_tokens: 900 }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const detail = (await res.text()).slice(0, 300);
          lastError = new Error(`Nebius ${res.status} for ${model}: ${detail}`);
          // 404 / 400 / 422 usually mean the model id is unknown or retired: try the next one.
          if ([400, 404, 422].includes(res.status)) continue;
          if (res.status === 402) {
            creditError = Object.assign(lastError, {
              status: 502,
              userMessage: "Your Nebius API credits are exhausted. Add Nebius credits or set a valid GEMINI_API_KEY in Settings > Secrets.",
            });
            lastError = creditError;
            break;
          }
          lastError = Object.assign(lastError, { status: 502 });
          break;
        }
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        const card = toCard(parseModelJSON(text), input);
        return { card, model };
      } catch (err) {
        lastError = err;
        if (err.status === 502) break;
        // Bad JSON or a timeout: give the next model a chance.
      } finally {
        clearTimeout(timer);
      }
    }
  }

  if (hasGemini) {
    try {
      return await writeWithGemini(input, messages, { geminiApiKey, geminiClient });
    } catch (err) {
      if (creditError) throw creditError;
      const msg = String(err?.message || "");
      if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(msg)) {
        lastError = Object.assign(err, {
          status: 502,
          userMessage: "Please check your GEMINI_API_KEY in Settings > Secrets.",
        });
      } else {
        lastError = err;
      }
    }
  }

  throw Object.assign(lastError || new Error("No model answered"), { status: 502 });
}

// Best-effort limiter with periodic pruning so memory stays bounded under traffic bursts.
const hits = new Map();
const MAX_TRACKED_KEYS = 5000;
export function rateLimited(key, { perMinute = 6, perDay = 60, now = Date.now() } = {}) {
  if (hits.size > MAX_TRACKED_KEYS) {
    for (const [k, timestamps] of hits) {
      const fresh = timestamps.filter((t) => now - t < 86_400_000);
      if (fresh.length) hits.set(k, fresh);
      else hits.delete(k);
    }
    while (hits.size > MAX_TRACKED_KEYS) {
      const oldestKey = hits.keys().next().value;
      hits.delete(oldestKey);
    }
  }
  const list = (hits.get(key) || []).filter((t) => now - t < 86_400_000);
  const lastMinute = list.filter((t) => now - t < 60_000).length;
  if (lastMinute >= perMinute || list.length >= perDay) {
    if (list.length) hits.set(key, list);
    else hits.delete(key);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}
