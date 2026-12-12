// Server-side custom card illustration generator using Gemini image generation.
import { GoogleGenAI } from "@google/genai";
import { OCCASIONS, clean } from "./greet.js";
import { PHOTO_TYPES } from "./photo.js";

export const GEMINI_IMAGE_MODEL = "gemini-3.1-flash-lite-image";
export const MAX_ART_BYTES = 5_000_000;

export const STYLE_PRESETS = [
  "Watercolor painting",
  "Madhubani folk art",
  "3D clay illustration",
  "Vintage gold foil",
  "Kalamkari hand-painted",
  "Minimalist paper cut",
];

const OCCASION_SUBJECTS = {
  christmas: "festive Christmas celebration with glowing ornaments, pine branches, stars and warm lights",
  newyear: "joyful New Year celebration with shimmering fireworks, celebratory sky and golden sparkles",
  pongal: "vibrant Pongal and Sankranti harvest sunrise with a traditional clay pot, sugarcane, marigold flowers and kolam motifs",
  season: "warm Indian festive season with glowing clay diyas, marigold garlands and soft lantern light",
};

const OCCASION_PALETTES = {
  christmas: "deep emerald green, antique gold and warm candlelight accents so the bottom edge blends smoothly into dark evergreen #0F3D2E",
  newyear: "midnight indigo, rose magenta and champagne gold accents so the bottom edge blends smoothly into deep indigo #13153A",
  pongal: "warm sunlit cream, terracotta, turmeric yellow and marigold orange accents so the bottom edge blends smoothly into warm cream #FFF1C9",
  season: "rich maroon, glowing amber and saffron gold accents so the bottom edge blends smoothly into deep burgundy #3B0A1E",
};

let cachedKey = "";
let cachedClient = null;
function getGeminiClient(apiKey) {
  const trimmed = apiKey.trim();
  if (cachedClient && cachedKey === trimmed) return cachedClient;
  cachedKey = trimmed;
  cachedClient = new GoogleGenAI({
    apiKey: trimmed,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return cachedClient;
}

const isRealGeminiKey = (key) => typeof key === "string" && Boolean(key.trim()) && key.trim() !== "MY_GEMINI_API_KEY";

export function normalizeArtInput(body = {}) {
  const safe = body && typeof body === "object" ? body : {};
  const occasion = typeof safe.occasion === "string" && Object.hasOwn(OCCASIONS, safe.occasion) ? safe.occasion : "christmas";
  return {
    style: clean(safe.style, 240),
    wish: clean(safe.wish, 240),
    occasion,
  };
}

export function buildArtPrompt({ style, occasion = "christmas", wish = "" }) {
  const subject = OCCASION_SUBJECTS[occasion] || OCCASION_SUBJECTS.christmas;
  const palette = OCCASION_PALETTES[occasion] || OCCASION_PALETTES.christmas;
  const lines = [
    `Create a rich, family-friendly greeting card header illustration in this exact visual style: ${style}.`,
    `Festive scene subject: ${subject}.`,
    wish ? `Subtle visual inspiration from the wish (show visually, never as text): ${wish}.` : "",
    `Color harmony: ${palette}.`,
    "Composition: full-bleed horizontal 3:2 card header artwork with the focal subject balanced in the upper two-thirds and softer uncluttered tone near the bottom edge.",
    "Strict rules: NO text, NO letters, NO words, NO numbers, NO watermarks, NO signatures, NO borders or picture frames.",
  ].filter(Boolean);
  return lines.join(" ");
}

function matchesImageMagic(bytes, mimeType) {
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (mimeType === "image/webp") return bytes.slice(0, 4).toString("ascii") === "RIFF" && bytes.slice(8, 12).toString("ascii") === "WEBP";
  return false;
}

export async function generateCardArt(input, { geminiApiKey, geminiClient } = {}) {
  const cleanInput = normalizeArtInput(input);
  if (!cleanInput.style) {
    throw Object.assign(new Error("Describe a card style first."), { status: 400, userMessage: "Describe a card style first." });
  }
  if (!geminiClient && !isRealGeminiKey(geminiApiKey)) {
    throw Object.assign(new Error("GEMINI_API_KEY is not configured"), {
      status: 503,
      userMessage: "Add a billing-enabled GEMINI_API_KEY in Settings > Secrets to generate custom card styles.",
    });
  }

  const ai = geminiClient || getGeminiClient(geminiApiKey);
  const prompt = buildArtPrompt(cleanInput);

  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_IMAGE_MODEL,
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "3:2",
        },
      },
    });
  } catch (err) {
    const msg = String(err?.message || "");
    if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(msg)) {
      throw Object.assign(err, {
        status: 502,
        userMessage: "Please check your GEMINI_API_KEY in Settings > Secrets.",
      });
    }
    if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
      throw Object.assign(err, {
        status: 429,
        userMessage: "Image generation quota reached. Use a billing-enabled GEMINI_API_KEY in Settings > Secrets.",
      });
    }
    throw Object.assign(err, {
      status: 502,
      userMessage: "Couldn't generate that card style right now. Please try again.",
    });
  }

  const parts = response?.candidates?.[0]?.content?.parts ?? [];
  let imagePart = null;
  for (const part of parts) {
    if (part?.thought) continue;
    if (part?.inlineData?.data) {
      imagePart = part.inlineData;
      break;
    }
  }
  if (!imagePart?.data) {
    throw Object.assign(new Error("Model returned no image data"), {
      status: 502,
      userMessage: "Couldn't render an illustration for that style. Try a different description.",
    });
  }

  const mimeType = Object.hasOwn(PHOTO_TYPES, imagePart.mimeType) ? imagePart.mimeType : "image/png";
  const ext = PHOTO_TYPES[mimeType];
  const bytes = Buffer.from(imagePart.data, "base64");
  if (!bytes.length || bytes.length > MAX_ART_BYTES || !matchesImageMagic(bytes, mimeType)) {
    throw Object.assign(new Error("Generated image failed validation"), {
      status: 502,
      userMessage: "The generated artwork couldn't be verified. Please try again.",
    });
  }

  return { bytes, type: mimeType, ext, model: GEMINI_IMAGE_MODEL, occasion: cleanInput.occasion };
}
