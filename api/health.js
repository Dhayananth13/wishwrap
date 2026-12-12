// GET /api/health — quick check that the deploy has its key and which models it will try.
import { modelList } from "../lib/greet.js";

export default function handler(req, res) {
  res.status(200).json({
    ok: true,
    nebiusKeySet: Boolean(process.env.NEBIUS_API_KEY),
    photoStorageConnected: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    models: modelList(process.env.NEBIUS_MODEL),
  });
}
