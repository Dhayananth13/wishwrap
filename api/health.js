// GET /api/health — what this deploy has configured (never the values) and which models it will try.
import { modelList } from "../lib/greet.js";

// ?check=nebius also asks Nebius whether it accepts the key, and returns only the status code.
async function nebiusCheck() {
  if (!process.env.NEBIUS_API_KEY) return { ok: false, status: null, meaning: "NEBIUS_API_KEY is not set" };
  try {
    const res = await fetch("https://api.tokenfactory.nebius.com/v1/models", { headers: { Authorization: `Bearer ${process.env.NEBIUS_API_KEY.trim()}` } });
    const meaning = { 200: "key accepted", 401: "key rejected: wrong, revoked or mistyped key", 402: "no credits or billing not set up", 403: "key lacks access", 429: "rate limited" }[res.status] || "unexpected response";
    const hasSpaces = process.env.NEBIUS_API_KEY !== process.env.NEBIUS_API_KEY.trim();
    return { ok: res.ok, status: res.status, meaning, keyHasSurroundingSpaces: hasSpaces, keyLooksLikeTavily: process.env.NEBIUS_API_KEY.trim().startsWith("tvly-") };
  } catch (err) {
    return { ok: false, status: null, meaning: `could not reach Nebius: ${err.message}` };
  }
}

export default async function handler(req, res) {
  const deep = String(req.query?.check || new URL(req.url, "http://x").searchParams.get("check") || "") === "nebius";
  res.status(200).json({
    ...(deep ? { nebius: await nebiusCheck() } : {}),
    ok: true,
    nebiusKeySet: Boolean(process.env.NEBIUS_API_KEY),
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
