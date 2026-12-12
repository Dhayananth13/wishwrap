// Local server: serves the static site and the api/ functions like Vercel does.
// Without NEBIUS_API_KEY it runs in mock mode with a canned model reply, so the UI can be tested offline.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT || 3000);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };

process.env.DEV_PHOTO_ORIGIN ||= `http://localhost:${port}`;

if (!process.env.NEBIUS_API_KEY) {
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

function vercelResponse(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); return res; };
  return res;
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  try {
    if (url.pathname.startsWith("/api/")) {
      const name = url.pathname.slice(5).replace(/[^a-z]/g, "");
      req.headers["x-forwarded-proto"] ||= "http";
      const mod = await import(join(root, "api", `${name}.js`));
      let raw = "";
      for await (const chunk of req) raw += chunk;
      try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = raw; }
      // Web-standard handlers (export async function GET/POST(request)) as Vercel runs them.
      if (typeof mod[req.method] === "function") {
        const request = new Request(`http://localhost:${port}${req.url}`, {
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
      return mod.default(req, vercelResponse(res));
    }
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = normalize(join(root, path));
    if (!file.startsWith(root)) { res.statusCode = 403; return res.end(); }
    const data = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
    res.end(data);
  } catch (err) {
    res.statusCode = err.code === "ENOENT" || err.code === "ERR_MODULE_NOT_FOUND" ? 404 : 500;
    res.end(res.statusCode === 404 ? "Not found" : "Server error");
  }
}).listen(port, () => console.log(`Wishwrap on http://localhost:${port}`));
