// Tests for custom-styled festival card art generation (lib/art.js & card URL round-trip).
import test from "node:test";
import assert from "node:assert/strict";
import { buildArtPrompt, generateCardArt, GEMINI_IMAGE_MODEL, normalizeArtInput } from "../lib/art.js";
import { encodeCard, normalizeInput, toCard } from "../lib/greet.js";
import { decodeCard } from "../assets/card.js";

// Valid 1x1 PNG bytes
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZcAAAAASUVORK5CYII=",
  "base64",
);

test("normalizeArtInput cleans style/wish and guards prototype occasion keys", () => {
  const clean = normalizeArtInput({
    style: "  <b>Madhubani folk art</b> with gold leaf  ",
    occasion: "constructor",
    wish: "For Amma in Madurai",
  });
  assert.equal(clean.style, "b Madhubani folk art /b with gold leaf");
  assert.equal(clean.occasion, "christmas");
  assert.equal(clean.wish, "For Amma in Madurai");

  const pongal = normalizeArtInput({ style: "Watercolor", occasion: "pongal" });
  assert.equal(pongal.occasion, "pongal");
});

test("buildArtPrompt incorporates described style, occasion harmony, and no-text constraint", () => {
  const prompt = buildArtPrompt({
    style: "3D clay miniature diorama",
    occasion: "pongal",
    wish: "Filter coffee and sugarcane",
  });
  assert.match(prompt, /3D clay miniature diorama/);
  assert.match(prompt, /Pongal/);
  assert.match(prompt, /NO text/i);
  assert.match(prompt, /Filter coffee and sugarcane/);
});

test("generateCardArt validates style, skips thought parts, and verifies returned PNG magic bytes", async () => {
  await assert.rejects(
    () => generateCardArt({ style: "   " }, { geminiApiKey: "fake-key" }),
    /Describe a card style first/,
  );

  await assert.rejects(
    () => generateCardArt({ style: "Watercolor" }, { geminiApiKey: "MY_GEMINI_API_KEY" }),
    /GEMINI_API_KEY/,
  );

  let capturedArgs = null;
  const fakeClient = {
    models: {
      async generateContent(args) {
        capturedArgs = args;
        return {
          candidates: [{
            content: {
              parts: [
                { thought: true, text: "thinking about composition..." },
                { inlineData: { mimeType: "image/png", data: PNG_BYTES.toString("base64") } },
              ],
            },
          }],
        };
      },
    },
  };

  const result = await generateCardArt(
    { style: "Kalamkari textile illustration", occasion: "season" },
    { geminiClient: fakeClient },
  );
  assert.equal(capturedArgs.model, GEMINI_IMAGE_MODEL);
  assert.equal(capturedArgs.config.imageConfig.aspectRatio, "3:2");
  assert.equal(result.type, "image/png");
  assert.equal(result.ext, "png");
  assert.equal(result.occasion, "season");
  assert.ok(result.bytes.equals(PNG_BYTES));
});

test("generateCardArt rejects disguised or corrupt image bytes", async () => {
  const badClient = {
    models: {
      async generateContent() {
        return {
          candidates: [{
            content: {
              parts: [{ inlineData: { mimeType: "image/png", data: Buffer.from("<svg>bad</svg>").toString("base64") } }],
            },
          }],
        };
      },
    },
  };
  await assert.rejects(
    () => generateCardArt({ style: "Oil painting" }, { geminiClient: badClient }),
    /failed validation/,
  );
});

test("validated custom art URLs pass through normalizeInput, toCard, and decodeCard", () => {
  const blobUrl = "https://abc123.public.blob.vercel-storage.com/cards/art-test123.png";
  const evilUrl = "https://evil.example/art.png";

  const cleanOk = normalizeInput({ prompt: "Happy Pongal", occasion: "pongal", art: blobUrl });
  assert.equal(cleanOk.art, blobUrl);

  const cleanBad = normalizeInput({ prompt: "Happy Pongal", occasion: "pongal", art: evilUrl });
  assert.equal(cleanBad.art, "");

  const card = toCard({ occasion: "pongal", language: "en", tone: "warm", title: "Pongal", message: "Happy Pongal!" }, cleanOk);
  assert.equal(card.art, blobUrl);

  // Client decodeCard preserves allowed art URLs and strips untrusted ones
  globalThis.location = { origin: "http://localhost:3000" };
  const decoded = decodeCard(`#${encodeCard(card)}`);
  assert.equal(decoded.art, blobUrl);

  const tampered = decodeCard(`#${encodeCard({ ...card, art: evilUrl })}`);
  assert.equal(tampered.art, "");
});
