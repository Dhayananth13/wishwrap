// Live, redacted mirror of the last iMessage turns (GET /api/turns), for judges without an iPhone.
// Each turn is its own small public blob under mirror/ (unique names, so no stale CDN copies).
// Phone numbers and email addresses are removed before anything is stored.
import { del, list, put } from "@vercel/blob";

const KEEP = 20;
const memory = [];

export function redact(text) {
  return String(text || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone]")
    .replace(/https?:\/\/\S+\/c\.html#\S+/g, "[card link]")
    .slice(0, 600);
}

export async function recordTurn({ direction, text, latencyMs = null, model = null, service = "" }) {
  const turn = { at: new Date().toISOString(), direction, text: redact(text), latency_ms: latencyMs, model, service };
  memory.unshift(turn);
  memory.length = Math.min(memory.length, KEEP);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return turn;
  try {
    const name = `mirror/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.json`;
    await put(name, JSON.stringify(turn), { access: "public", contentType: "application/json", addRandomSuffix: false });
  } catch (err) {
    console.error("mirror write failed:", err.message);
  }
  return turn;
}

export async function recentTurns(limit = 10) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return memory.slice(0, limit);
  try {
    const { blobs } = await list({ prefix: "mirror/", limit: 200 });
    const sorted = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    const old = sorted.slice(KEEP * 2).map((b) => b.url);
    if (old.length) del(old).catch(() => {});
    const turns = await Promise.all(sorted.slice(0, limit).map((b) => fetch(b.url).then((r) => r.json()).catch(() => null)));
    return turns.filter(Boolean);
  } catch (err) {
    console.error("mirror read failed:", err.message);
    return memory.slice(0, limit);
  }
}

export function median(nums) {
  const v = nums.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : Math.round((v[mid - 1] + v[mid]) / 2);
}
