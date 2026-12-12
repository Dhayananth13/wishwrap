// Wishwrap's text conversation, shared by the Linq iMessage webhook (api/linq.js)
// and the web tester for judges without an iPhone (api/brain.js).
// One request → 2 messages: the card text, then the animated-card link (links never go in a
// chat's first outbound message, and the card text reads well on its own in the thread).
import { cardUrl, modelList, normalizeInput, writeGreeting } from "./greet.js";
import { LABELS } from "../assets/card.js";

export const WELCOME = [
  "Hi, I'm Wishwrap 🎄 Text me who the card is for and I'll write it in their language: English, Tamil, Hindi, Telugu, Kannada or Malayalam.",
  "Try: \"Pongal card for Paati from Priya, in Tamil. She loves sakkarai pongal.\" Then reply \"now in Hindi\" or \"make it funnier\" to change it.",
];
export const BUSY = "Sorry, my card writer is busy right now 🎅 Please try again in a minute.";

const GREETING_WORDS = new Set(["start", "hi", "hello", "hey", "help", "vanakkam", "namaste", "namaskar", "hii", "menu"]);
const REVISION = /^(?:now |make it |in |more |less |shorter|longer|funnier|another|again|redo|try again|change|different|warmer|formal|poetic)/i;
const MENTION = /@?wish\s?wrap[:,]?/i;

// What kind of message this is. In group chats Wishwrap only answers when named.
export function classify(text, { isGroup = false } = {}) {
  const raw = (text || "").trim();
  if (isGroup && !MENTION.test(raw)) return { kind: "ignore", text: "" };
  const clean = raw.replace(MENTION, "").trim();
  if (!clean) return { kind: isGroup ? "help" : "ignore", text: "" };
  const words = clean.toLowerCase().replace(/[!.?]/g, "").split(/\s+/);
  if (words.length <= 2 && words.every((w) => GREETING_WORDS.has(w))) return { kind: "help", text: clean };
  if (clean.length < 100 && !/card for|wish for|greeting for/i.test(clean) && REVISION.test(clean)) return { kind: "revision", text: clean };
  return { kind: "request", text: clean };
}

export function cardMessages(card, url) {
  const L = LABELS[card.language] || LABELS.en;
  const body = [
    `${card.emoji || "✨"} ${card.title}`,
    "",
    card.to ? L.dear(card.to) : null,
    card.message,
    card.from ? `— ${L.love(card.from)}` : null,
  ].filter((line) => line !== null).join("\n");
  const link = `🎴 Your animated card, with music: ${url}\nForward it on WhatsApp or iMessage. Reply "now in Hindi", "make it funnier" or "shorter" to change it.`;
  return [body, link];
}

// previous = the person's last real request in this thread (for revisions), if known.
export async function think({ text, isGroup = false, previous = "", baseUrl, apiKey, geminiApiKey, models, fetchImpl, timeoutMs = 6000 }) {
  const { kind, text: clean } = classify(text, { isGroup });
  if (kind === "ignore") return { kind, messages: [] };
  if (kind === "help") return { kind, messages: WELCOME };
  if (kind === "revision" && !previous) return { kind, messages: ["Tell me who the card is for first, e.g. \"Christmas card for Amma from Priya in Tamil\"."] };

  const prompt = kind === "revision" ? `${previous}\nRevision request: ${clean}`.slice(-600) : clean;
  try {
    // Two models at most with a 6 s budget each keeps replies inside the 15 s judge test.
    const { card, model } = await writeGreeting(normalizeInput({ prompt, source: "linq" }), {
      apiKey,
      geminiApiKey,
      models: modelList(models).slice(0, 2),
      fetchImpl,
      timeoutMs,
    });
    const url = cardUrl(baseUrl, card);
    return { kind, prompt, card, url, model, messages: cardMessages(card, url) };
  } catch (err) {
    return { kind, prompt, error: err.message, messages: [BUSY] };
  }
}

// From recent chat messages (newest first), the sender's last request that wasn't a revision.
export function lastRequest(messages, { isGroup = false } = {}) {
  for (const m of messages) {
    if (m.fromMe) continue;
    const c = classify(m.text, { isGroup });
    if (c.kind === "request") return c.text;
  }
  return "";
}
