// GET /api/health — what this deploy has configured (never the values) and which models it will try.
import { modelList } from "../lib/greet.js";

export default function handler(req, res) {
  res.status(200).json({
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
