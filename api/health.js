// GET /api/health — what this deploy has configured (never the values) and which models it will try.
import { modelList } from "../lib/greet.js";

// ?check=nebius also asks Nebius whether it accepts the key, and returns only the status code.
async function nebiusCheck() {
  if (!process.env.NEBIUS_API_KEY) return { ok: false, status: null, meaning: "NEBIUS_API_KEY is not set" };
  try {
    const res = await fetch("https://api.tokenfactory.nebius.com/v1/models", { headers: { Authorization: `Bearer ${process.env.NEBIUS_API_KEY.trim()}` } });
    const meaning = { 200: "key accepted", 401: "key rejected: wrong, revoked or mistyped key", 402: "no credits or billing not set up", 403: "key lacks access", 429: "rate limited" }[res.status] || "unexpected response";
    const hasSpaces = process.env.NEBIUS_API_KEY !== process.env.NEBIUS_API_KEY.trim();
    let availableModels = [];
    if (res.ok) {
      const payload = await res.json().catch(() => ({}));
      availableModels = Array.isArray(payload?.data) ? payload.data.map((m) => m.id).filter(Boolean) : [];
    }
    const configured = modelList(process.env.NEBIUS_MODEL);
    const matchedModels = configured.filter((m) => availableModels.includes(m));
    return {
      ok: res.ok,
      status: res.status,
      meaning,
      keyHasSurroundingSpaces: hasSpaces,
      keyLooksLikeTavily: process.env.NEBIUS_API_KEY.trim().startsWith("tvly-"),
      matchedModels,
    };
  } catch (err) {
    return { ok: false, status: null, meaning: `could not reach Nebius: ${err.message}` };
  }
}

export default async function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (req.method && req.method !== "GET") return res.status(405).json({ error: "Use GET" });
  const deep = String(req.query?.check || new URL(req.url, "http://x").searchParams.get("check") || "") === "nebius";
  res.status(200).json({
    ...(deep ? { nebius: await nebiusCheck() } : {}),
    ok: true,
    nebiusKeySet: Boolean(process.env.NEBIUS_API_KEY),
    geminiFallbackConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== "MY_GEMINI_API_KEY"),
    customArtConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== "MY_GEMINI_API_KEY"),
    photoStorageConnected: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    linq: {
      apiKeySet: Boolean(process.env.LINQ_API_KEY),
      webhookSecretSet: Boolean(process.env.LINQ_WEBHOOK_SECRET),
      webhook: "/api/linq",
    },
    userTelemetryConfigured: Boolean(process.env.MS_INGEST_KEY && process.env.MS_PROJECT_ID && process.env.MS_HASH_SECRET),
    models: modelList(process.env.NEBIUS_MODEL),
  });
}
