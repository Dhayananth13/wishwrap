// POST /api/upload — stores a card photo in Vercel Blob and returns its public URL.
// Body: { "dataUrl": "data:image/jpeg;base64,..." } (already resized in the browser).
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { parseDataUrl } from "../lib/photo.js";
import { rateLimited } from "../lib/greet.js";

export default async function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(`upload:${ip}`, { perMinute: 6, perDay: 40 })) {
    return res.status(429).json({ error: "Too many photos at once. Try again in a minute." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  try {
    const { type, ext, bytes } = parseDataUrl(body?.dataUrl);
    const name = `cards/${Date.now().toString(36)}-${randomBytes(9).toString("hex")}.${ext}`;

    // Local dev without a Blob store: save next to the app instead.
    if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.DEV_PHOTO_ORIGIN) {
      await mkdir(".uploads/cards", { recursive: true });
      await writeFile(`.uploads/${name}`, bytes);
      return res.status(200).json({ url: `/.uploads/${name}` });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw Object.assign(new Error("Blob store not connected"), { status: 500 });

    const blob = await put(name, bytes, { access: "public", contentType: type, addRandomSuffix: false, cacheControlMaxAge: 31536000 });
    console.log(JSON.stringify({ event: "photo", bytes: bytes.length }));
    return res.status(200).json({ url: blob.url });
  } catch (err) {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
    console.error("upload failed:", err.message);
    return res.status(500).json({ error: "The photo couldn't be saved. Try again, or make the card without it." });
  }
}
