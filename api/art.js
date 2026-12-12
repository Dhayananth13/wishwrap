// POST /api/art — generates custom festival card artwork from a user's style description
// using Gemini image generation and stores it alongside card photos so shareable links can display it.
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { generateCardArt, normalizeArtInput } from "../lib/art.js";
import { rateLimited } from "../lib/greet.js";

export default async function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(`art:${ip}`, { perMinute: 4, perDay: 30 })) {
    return res.status(429).json({ error: "Too many custom card styles at once. Try again in a minute." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const input = normalizeArtInput(body);
  if (!input.style) {
    return res.status(400).json({ error: "Describe the card art style you want first." });
  }

  try {
    const { bytes, type, ext, model, occasion } = await generateCardArt(input, {
      geminiApiKey: process.env.GEMINI_API_KEY,
    });
    const name = `cards/art-${Date.now().toString(36)}-${randomBytes(9).toString("hex")}.${ext}`;

    if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.DEV_PHOTO_ORIGIN) {
      await mkdir(".uploads/cards", { recursive: true });
      await writeFile(`.uploads/${name}`, bytes);
      console.log(JSON.stringify({ event: "art", occasion, model, bytes: bytes.length }));
      return res.status(200).json({ url: `/.uploads/${name}`, model });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw Object.assign(new Error("Blob store not connected"), {
        status: 500,
        userMessage: "Image storage is not connected on this server.",
      });
    }

    const blob = await put(name, bytes, {
      access: "public",
      contentType: type,
      addRandomSuffix: false,
      cacheControlMaxAge: 31536000,
    });
    console.log(JSON.stringify({ event: "art", occasion, model, bytes: bytes.length }));
    return res.status(200).json({ url: blob.url, model });
  } catch (err) {
    console.error("art generation failed:", err.message);
    return res.status(err.status || 500).json({
      error: err.userMessage || "Couldn't generate custom card art right now. Please try again.",
    });
  }
}
