// Photo rules shared by the upload API and the greet API.
// Photos are resized and re-encoded in the browser before upload, so they arrive small and without EXIF/GPS.

export const MAX_PHOTO_BYTES = 1_500_000;
export const PHOTO_TYPES = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png" };

// Only photos we stored ourselves may appear on a card.
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/cards\/[A-Za-z0-9._-]+$/;

export function isAllowedPhotoUrl(url, { devOrigin = process.env.DEV_PHOTO_ORIGIN } = {}) {
  if (typeof url !== "string" || url.length > 300) return false;
  if (BLOB_HOST.test(url)) return true;
  if (devOrigin) {
    if (/^\/\.uploads\/cards\/[A-Za-z0-9._-]+$/.test(url)) return true;
    const dev = new RegExp(`^${devOrigin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/\\.uploads/cards/[A-Za-z0-9._-]+$`);
    return dev.test(url);
  }
  return false;
}

// Accepts "data:image/jpeg;base64,...". Returns { type, ext, bytes } or throws with a status.
export function parseDataUrl(dataUrl) {
  const fail = (message, status = 400) => Object.assign(new Error(message), { status });
  if (typeof dataUrl !== "string") throw fail("No photo received.");
  const match = /^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw fail("Use a JPG, PNG or WebP photo.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > MAX_PHOTO_BYTES) throw fail("That photo is too large. Try a smaller one.", 413);
  if (!looksLikeImage(bytes, match[1])) throw fail("That file isn't a valid photo.");
  return { type: match[1], ext: PHOTO_TYPES[match[1]], bytes };
}

// Check the file's magic bytes match its declared type.
function looksLikeImage(b, type) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (type === "image/webp") return b.slice(0, 4).toString("ascii") === "RIFF" && b.slice(8, 12).toString("ascii") === "WEBP";
  return false;
}
