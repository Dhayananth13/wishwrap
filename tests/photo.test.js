import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedPhotoUrl, parseDataUrl } from "../lib/photo.js";
import { normalizeInput, toCard } from "../lib/greet.js";

const JPEG = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");
const BLOB = "https://abc123.public.blob.vercel-storage.com/cards/mx1-0f0f.jpg";

test("parseDataUrl accepts real images and rejects disguised files", () => {
  assert.equal(parseDataUrl(JPEG).ext, "jpg");
  const fakePng = "data:image/png;base64," + Buffer.from("<script>").toString("base64");
  assert.throws(() => parseDataUrl(fakePng), /valid photo/);
  assert.throws(() => parseDataUrl("data:image/svg+xml;base64,PHN2Zz4="), /JPG, PNG or WebP/);
  assert.throws(() => parseDataUrl(undefined), /No photo/);
  const huge = "data:image/jpeg;base64," + Buffer.alloc(1_600_000, 0xff).toString("base64");
  assert.throws(() => parseDataUrl(huge), (e) => e.status === 413);
});

test("only our own stored photos are allowed on cards", () => {
  assert.equal(isAllowedPhotoUrl(BLOB, { devOrigin: "" }), true);
  assert.equal(isAllowedPhotoUrl("https://evil.example/cards/x.jpg", { devOrigin: "" }), false);
  assert.equal(isAllowedPhotoUrl("https://abc.public.blob.vercel-storage.com/other/x.jpg", { devOrigin: "" }), false);
  assert.equal(isAllowedPhotoUrl("javascript:alert(1)", { devOrigin: "" }), false);
  assert.equal(isAllowedPhotoUrl("http://localhost:3000/.uploads/cards/a.jpg", { devOrigin: "http://localhost:3000" }), true);
  assert.equal(isAllowedPhotoUrl("http://localhost:3000/.uploads/cards/../x", { devOrigin: "http://localhost:3000" }), false);
});

test("cards carry a photo only when it is one of ours", () => {
  const raw = { title: "t", message: "m", occasion: "christmas", language: "en" };
  delete process.env.DEV_PHOTO_ORIGIN;
  assert.equal(toCard(raw, normalizeInput({ to: "A", photo: BLOB })).photo, BLOB);
  assert.equal(toCard(raw, normalizeInput({ to: "A", photo: "https://evil.example/x.jpg" })).photo, undefined);
});
