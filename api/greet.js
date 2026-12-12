// POST /api/greet — writes a greeting with a Nebius open model and returns the card plus its share link.
import { cardUrl, hasRequest, modelList, normalizeInput, rateLimited, writeGreeting } from "../lib/greet.js";

function baseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  return `${proto}://${host}`;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const input = normalizeInput(body || {});
  if (!hasRequest(input)) return res.status(400).json({ error: "Tell me who the card is for or what it should say." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  // The agent shares one IP, so it gets a looser limit than a single browser.
  const limits = input.source === "asi1" ? { perMinute: 40, perDay: 2000 } : { perMinute: 6, perDay: 60 };
  if (rateLimited(`${input.source}:${ip}`, limits)) {
    return res.status(429).json({ error: "Too many cards at once. Try again in a minute." });
  }

  try {
    const { card, model } = await writeGreeting(input, {
      apiKey: process.env.NEBIUS_API_KEY,
      models: modelList(process.env.NEBIUS_MODEL),
    });
    // One log line per card: a simple usage record you can show judges from the Vercel logs.
    console.log(JSON.stringify({ event: "card", source: input.source, occasion: card.occasion, language: card.language, model }));
    return res.status(200).json({ card, url: cardUrl(baseUrl(req), card), model });
  } catch (err) {
    console.error("greet failed:", err.message);
    return res.status(err.status || 500).json({ error: "The card writer is busy. Please try again." });
  }
}
