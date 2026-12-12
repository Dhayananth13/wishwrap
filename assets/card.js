// Shared by the maker (index.html) and the card page (c.html).
import { ART } from "./art.js";
import { CARD_ART } from "./card-art.js";
import { CONFIG } from "./config.js";

export const SCRIPT_CLASS = { en: "s-en", ta: "s-ta", hi: "s-hi", te: "s-te", kn: "s-kn", ml: "s-ml" };

// Card chrome in the card's own language.
export const LABELS = {
  en: { forName: (n) => `For ${n}`, forYou: "A card for you", tap: "Tap to open", dear: (n) => `Dear ${n},`, love: (n) => `With love, ${n}`, christmas: "Christmas", newyear: "New Year 2027", pongal: "Pongal", season: "Season's greetings" },
  ta: { forName: (n) => n, forYou: "உங்களுக்கு ஒரு வாழ்த்து", tap: "திறக்கத் தொடவும்", dear: (n) => `அன்புள்ள ${n},`, love: (n) => `அன்புடன், ${n}`, christmas: "கிறிஸ்துமஸ்", newyear: "புத்தாண்டு 2027", pongal: "பொங்கல்", season: "பண்டிகை வாழ்த்துகள்" },
  hi: { forName: (n) => n, forYou: "आपके लिए एक शुभकामना", tap: "खोलने के लिए छुएँ", dear: (n) => `प्रिय ${n},`, love: (n) => `प्यार सहित, ${n}`, christmas: "क्रिसमस", newyear: "नया साल 2027", pongal: "संक्रांति", season: "त्योहार की शुभकामनाएँ" },
  te: { forName: (n) => n, forYou: "మీకు ఒక శుభాకాంక్ష", tap: "తెరవడానికి తాకండి", dear: (n) => `ప్రియమైన ${n},`, love: (n) => `ప్రేమతో, ${n}`, christmas: "క్రిస్మస్", newyear: "నూతన సంవత్సరం 2027", pongal: "సంక్రాంతి", season: "పండుగ శుభాకాంక్షలు" },
  kn: { forName: (n) => n, forYou: "ನಿಮಗೊಂದು ಶುಭಾಶಯ", tap: "ತೆರೆಯಲು ಸ್ಪರ್ಶಿಸಿ", dear: (n) => `ಪ್ರೀತಿಯ ${n},`, love: (n) => `ಪ್ರೀತಿಯಿಂದ, ${n}`, christmas: "ಕ್ರಿಸ್ಮಸ್", newyear: "ಹೊಸ ವರ್ಷ 2027", pongal: "ಸಂಕ್ರಾಂತಿ", season: "ಹಬ್ಬದ ಶುಭಾಶಯಗಳು" },
  ml: { forName: (n) => n, forYou: "നിങ്ങൾക്കൊരു ആശംസ", tap: "തുറക്കാൻ തൊടുക", dear: (n) => `പ്രിയപ്പെട്ട ${n},`, love: (n) => `സ്നേഹത്തോടെ, ${n}`, christmas: "ക്രിസ്മസ്", newyear: "പുതുവത്സരം 2027", pongal: "പൊങ്കൽ", season: "ഉത്സവ ആശംസകൾ" },
};
const THEMES = ["snow", "fireworks", "kolam", "lights"];

// A card may only show photos stored by Wishwrap (Vercel Blob), or this site's own dev uploads.
const BLOB_PHOTO = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/cards\/[A-Za-z0-9._-]+$/;
export function safePhoto(url) {
  if (typeof url !== "string") return "";
  if (BLOB_PHOTO.test(url)) return url;
  if (/^\/\.uploads\/cards\/[A-Za-z0-9._-]+$/.test(url)) return url;
  if (url.startsWith(`${location.origin}/.uploads/cards/`) && /^[A-Za-z0-9._-]+$/.test(url.split("/").pop())) return url;
  return "";
}

export function decodeCard(hash) {
  const raw = (hash || "").replace(/^#/, "");
  if (!raw) return null;
  try {
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64 + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0));
    const card = JSON.parse(new TextDecoder().decode(bytes));
    if (!card || typeof card.message !== "string") return null;
    if (!THEMES.includes(card.theme)) card.theme = "snow";
    if (!SCRIPT_CLASS[card.language]) card.language = "en";
    card.photo = safePhoto(card.photo);
    card.art = safePhoto(card.art);
    return card;
  } catch {
    return null;
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function lines(parent, text, className) {
  text.split("\n").forEach((line, i) => {
    const span = el("span", "line", line);
    span.style.setProperty("--i", i);
    parent.append(span);
  });
  parent.classList.add(className);
}

// Small festival emblems shown beside the occasion label (from the Stitch designs).
const EMBLEMS = {
  snow: '<path d="M12 7a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity=".18"/><path d="M10 4.5h4v2.5h-4z" fill="currentColor"/><path d="M12 2v2.5M6.2 13.5h11.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
  fireworks: '<path d="M4 20 L9 7 L17 15 L4 20 Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="currentColor" fill-opacity=".2"/><path d="M14 6 L16 3 M19 9 L21 8 M17 12 L20 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="13" cy="9" r="1" fill="currentColor"/><circle cx="18" cy="6" r="1" fill="currentColor"/>',
  kolam: '<path d="M12 21V5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 16c-2.8 0-4.5-1.6-4.5-3.8 2.4 0 4.5 1.4 4.5 3.8ZM12 16c2.8 0 4.5-1.6 4.5-3.8-2.4 0-4.5 1.4-4.5 3.8ZM12 11c-2.5 0-4-1.4-4-3.4 2.1 0 4 1.2 4 3.4ZM12 11c2.5 0 4-1.4 4-3.4-2.1 0-4 1.2-4 3.4Z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 5c-1.5-1.2-1.5-2.8 0-3.5 1.5.7 1.5 2.3 0 3.5Z" fill="currentColor"/>',
  lights: '<path d="M12 3c1.6 2.1 2.2 3.6 1.5 5-.5 1-1.5 1.5-1.5 1.5s-1-.5-1.5-1.5C9.8 6.6 10.4 5.1 12 3Z" fill="currentColor"/><path d="M4 13c0 4.2 3.6 7 8 7s8-2.8 8-7c-2.6 1.2-5.3 1.6-8 1.6S6.6 14.2 4 13Z" stroke="currentColor" stroke-width="1.5" fill="currentColor" fill-opacity=".22" stroke-linejoin="round"/>',
};
const CORNER = '<path d="M2 16 C2 6 6 2 16 2 M2 9 C7 9 9 7 9 2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/><circle cx="5" cy="5" r="1.3" fill="currentColor"/>';
const CORNER_KOLAM = '<path d="M3 16 C3 7 7 3 16 3 M3 9 C8 9 9 8 9 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/><circle cx="5" cy="5" r="1.5" fill="currentColor"/><circle cx="13" cy="6" r="1.1" fill="currentColor"/><circle cx="6" cy="13" r="1.1" fill="currentColor"/>';

function svg(markup, className) {
  const ns = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(ns, "svg");
  s.setAttribute("viewBox", className.includes("corner") ? "0 0 32 32" : "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("class", className);
  s.innerHTML = markup; // fixed markup from this file only
  return s;
}

// Festival illustration: custom generated art first (if present & allowed), then Stitch image, then drawn SVG.
function artLayer(theme, customArt) {
  const box = el("div", "face-art");
  const baseSources = (CARD_ART[theme] || CARD_ART.snow).slice(CONFIG.localCardArt ? 0 : 1);
  const custom = safePhoto(customArt);
  const sources = custom ? [custom, ...baseSources] : baseSources;
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  let i = 0;
  const fallback = () => {
    img.remove();
    box.classList.add("is-drawn");
    box.insertAdjacentHTML("afterbegin", (ART[theme] || ART.snow)()); // fixed SVG from art.js
  };
  img.onerror = () => { i += 1; if (i < sources.length) img.src = sources[i]; else fallback(); };
  img.src = sources[0];
  box.append(img, el("div", "face-art-fade"), el("div", "face-sparkles"));
  return box;
}

// Builds the card face with textContent only, so nothing from the link is parsed as HTML.
export function renderCardFace(container, card) {
  if (!container || !card || typeof card !== "object") return;
  container.replaceChildren();
  const theme = THEMES.includes(card.theme) ? card.theme : "snow";
  container.dataset.theme = theme;
  const lang = SCRIPT_CLASS[card.language] ? card.language : "en";
  const L = LABELS[lang];
  const script = SCRIPT_CLASS[lang];
  container.lang = lang;
  container.classList.add("face");

  // Pongal sits inside a kolam-dot border with its own inner panel.
  const panel = theme === "kolam" ? el("div", "face-panel") : container;
  if (panel !== container) container.append(panel);

  panel.append(el("div", "face-frame"));
  const corner = theme === "kolam" ? CORNER_KOLAM : CORNER;
  ["tl", "tr", "bl", "br"].forEach((pos) => panel.append(svg(corner, `face-corner corner-${pos}`)));

  panel.append(artLayer(theme, card.art));

  const body = el("div", "face-content");
  if (card.photo) {
    const figure = el("figure", "face-photo");
    const img = document.createElement("img");
    img.src = card.photo;
    img.alt = card.from ? `Photo from ${card.from}` : "Photo from the sender";
    img.referrerPolicy = "no-referrer";
    img.decoding = "async";
    img.onerror = () => figure.remove();
    figure.append(img);
    body.append(figure);
  }

  const top = el("div", "face-top");
  top.append(svg(EMBLEMS[theme] || EMBLEMS.snow, "face-emblem"));
  top.append(el("span", `face-occasion ${script}`, L[card.occasion] || ""));
  body.append(top);

  if (card.to) body.append(el("p", `face-to ${script}`, L.dear(card.to)));
  body.append(el("h2", `face-title ${script}`, card.title || L[card.occasion] || ""));

  const msg = el("p", `face-body ${script}`);
  lines(msg, typeof card.message === "string" ? card.message : "", lang === "en" ? "is-english" : "is-native");
  body.append(msg);

  if (card.from) body.append(el("p", `face-from ${script}`, L.love(card.from)));
  panel.append(body);
}

// Background animation for each theme. Returns a stop function.
export function startTheme(canvas, theme) {
  const ctx = canvas?.getContext?.("2d");
  if (!ctx) return () => {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, dpr = 1, raf = 0, t = 0, stopped = false;
  const parts = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  const rand = (a, b) => a + Math.random() * (b - a);

  const painters = {
    snow() {
      if (!parts.length) for (let i = 0; i < 140; i++) parts.push({ x: rand(0, 1), y: rand(0, 1), r: rand(0.6, 2.6), s: rand(0.2, 0.9), o: rand(0, 6) });
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.y += (p.s * 0.6) / h * 2;
        if (p.y > 1.02) { p.y = -0.02; p.x = rand(0, 1); }
        const x = p.x * w + Math.sin(t * 0.01 + p.o) * 12 * p.s;
        ctx.globalAlpha = 0.35 + p.s * 0.6;
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(x, p.y * h, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    lights() {
      if (!parts.length) for (let i = 0; i < 46; i++) parts.push({ x: rand(0, 1), y: rand(0, 1), r: rand(6, 26), c: ["#F6A21E", "#E0457B", "#FFE7A3", "#7FD8C3"][i % 4], o: rand(0, 6) });
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        const a = 0.12 + 0.18 * (1 + Math.sin(t * 0.03 + p.o)) / 2;
        const g = ctx.createRadialGradient(p.x * w, p.y * h, 0, p.x * w, p.y * h, p.r);
        g.addColorStop(0, p.c); g.addColorStop(1, "transparent");
        ctx.globalAlpha = a; ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    fireworks() {
      // Clear each frame and draw short trails, so whatever is behind the canvas stays visible.
      ctx.clearRect(0, 0, w, h);
      if (t % 46 === 0 || parts.length === 0) {
        const cx = rand(0.15, 0.85) * w, cy = rand(0.08, 0.45) * h;
        const c = ["#F6A21E", "#E0457B", "#FFE7A3", "#7FD8C3", "#B79CFF"][Math.floor(rand(0, 5))];
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2, v = rand(1.2, 3.4);
          parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 70, c });
        }
      }
      ctx.lineCap = "round";
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        const px = p.x, py = p.y;
        p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.vx *= 0.985; p.life--;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = p.life / 70; ctx.strokeStyle = p.c; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px - p.vx * 3, py - p.vy * 3); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    kolam() {
      // Marigold petals drifting down over the Pongal sunrise.
      if (!parts.length) for (let i = 0; i < 38; i++) parts.push({ x: rand(0, 1), y: rand(-1, 1), s: rand(0.3, 1), a: rand(0, 6), c: ["#F6A21E", "#F08A12", "#FFD27A"][i % 3] });
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.y += p.s * 0.0012; p.a += 0.02 * p.s;
        if (p.y > 1.05) { p.y = -0.05; p.x = rand(0, 1); }
        ctx.save();
        ctx.translate(p.x * w + Math.sin(p.a) * 20, p.y * h);
        ctx.rotate(p.a);
        ctx.globalAlpha = 0.75; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.ellipse(0, 0, 3 + p.s * 4, 1.6 + p.s * 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };

  const paint = painters[theme] || painters.snow;
  function frame() {
    if (stopped || document.hidden) { raf = 0; return; }
    if (w > 0 && h > 0) {
      t++;
      paint();
    }
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  function onVisibility() {
    if (stopped || reduce) return;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", onVisibility);

  frame();
  if (reduce && w > 0 && h > 0 && theme === "fireworks") { for (let i = 0; i < 40; i++) { t++; paint(); } }
  if (reduce && w > 0 && h > 0 && theme === "kolam") { for (let i = 0; i < 200; i++) { t++; paint(); } }
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
