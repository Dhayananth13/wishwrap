// Local server: serves the static site and the api/ functions like Vercel does.
// Without NEBIUS_API_KEY it runs in mock mode with a canned model reply, so the UI can be tested offline.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 3000);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};
const ALLOWED_APIS = new Set(["art", "brain", "greet", "health", "linq", "turns", "upload"]);
const MAX_UPLOAD_BODY_BYTES = 2_500_000;
const MAX_API_BODY_BYTES = 65_536;

export function isAllowedApiName(name) {
  return typeof name === "string" && ALLOWED_APIS.has(name);
}

// Restricts static reads to public web files and enforces strict base-directory confinement.
export function resolveStaticFile(rawPathname, rootDir = root) {
  let pathname;
  try {
    pathname = decodeURIComponent(String(rawPathname || "/"));
  } catch {
    return null;
  }
  if (pathname.includes("\0")) return null;
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const isPublicRootFile = rel === "index.html" || rel === "c.html" || rel === "favicon.ico";
  const isPublicAsset = rel.startsWith("assets/") && !rel.split("/").some((seg) => seg === "" || seg.startsWith("."));
  const isUploadedPhoto = /^\.uploads\/cards\/[A-Za-z0-9._-]+$/.test(rel);
  if (!isPublicRootFile && !isPublicAsset && !isUploadedPhoto) return null;

  const baseDir = resolve(rootDir);
  const resolved = resolve(baseDir, rel);
  if (!resolved.startsWith(baseDir + sep)) return null;
  return resolved;
}

async function readBodyLimited(req, maxBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw Object.assign(new Error("Request body too large."), { status: 413 });
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function vercelResponse(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(obj)); return res; };
  return res;
}

export function createAppServer({ rootDir = root, listenPort = port } = {}) {
  return createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    const url = new URL(req.url, `http://localhost:${listenPort}`);
    try {
      if (url.pathname.startsWith("/api/")) {
        res.setHeader("Cache-Control", "no-store");
        const name = url.pathname.slice(5).replace(/\/+$/, "");
        if (!isAllowedApiName(name)) {
          res.statusCode = 404;
          return res.end(JSON.stringify({ error: "Not found" }));
        }
        req.headers["x-forwarded-proto"] ||= "http";
        const mod = await import(resolve(rootDir, "api", `${name}.js`));
        const limit = name === "upload" ? MAX_UPLOAD_BODY_BYTES : MAX_API_BODY_BYTES;
        const raw = await readBodyLimited(req, limit);
        try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = raw; }
        // Web-standard handlers (export async function GET/POST(request)) as Vercel runs them.
        if (typeof mod[req.method] === "function") {
          const request = new Request(`http://localhost:${listenPort}${req.url}`, {
            method: req.method,
            headers: Object.entries(req.headers).filter(([, v]) => typeof v === "string"),
            body: ["GET", "HEAD"].includes(req.method) ? undefined : raw,
          });
          const response = await mod[req.method](request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          return res.end(Buffer.from(await response.arrayBuffer()));
        }
        if (!mod.default) { res.statusCode = 405; return res.end("Method not allowed"); }
        return await mod.default(req, vercelResponse(res));
      }
      const file = resolveStaticFile(url.pathname, rootDir);
      if (!file) { res.statusCode = 404; return res.end("Not found"); }
      const data = await readFile(file);
      res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
      if (url.pathname.startsWith("/assets/")) {
        res.setHeader("Cache-Control", "public, max-age=300");
      }
      res.end(data);
    } catch (err) {
      if (err.status === 413) {
        res.statusCode = 413;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        return res.end(JSON.stringify({ error: err.message }));
      }
      res.statusCode = err.code === "ENOENT" || err.code === "ERR_MODULE_NOT_FOUND" ? 404 : 500;
      res.end(res.statusCode === 404 ? "Not found" : "Server error");
    }
  });
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  process.env.DEV_PHOTO_ORIGIN ||= `http://localhost:${port}`;
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== "MY_GEMINI_API_KEY");

  if (!process.env.NEBIUS_API_KEY && !hasGemini && process.env.NODE_ENV !== "production") {
    process.env.NEBIUS_API_KEY = "mock";
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      if (!String(url).includes("tokenfactory.nebius.com")) return realFetch(url, init);
      const content = JSON.stringify({
        occasion: "christmas", language: "ta", tone: "warm",
        to: "அம்மா", from: "ப்ரியா",
        title: "காப்பியும் கரோலும் நீங்களும்",
        message: "இனிய கிறிஸ்துமஸ் வாழ்த்துகள்!\nஉங்கள் வீடு காப்பி மணத்தாலும்\nசிரிப்பாலும் நிறையட்டும்.",
        emoji: "☕",
      });
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
    };
    console.log("Mock mode: no NEBIUS_API_KEY, model replies are canned.");
  }

  createAppServer().listen(port, "0.0.0.0", () => console.log(`Wishwrap on http://0.0.0.0:${port}`));
}
