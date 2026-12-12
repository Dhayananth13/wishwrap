// Full-bleed festival scenes for the page background (static SVG, nothing from user data).
// Each theme also sets the page accent colours used by the panel, buttons and dock.

export const THEME_COLORS = {
  snow: { accent: "#C8323C", accentInk: "#FFFFFF", glow: "#AFC3F0", label: "Christmas" },
  fireworks: { accent: "#6A3FD1", accentInk: "#FFFFFF", glow: "#B79CFF", label: "New Year" },
  kolam: { accent: "#D9690B", accentInk: "#FFFFFF", glow: "#FFD27A", label: "Pongal" },
  lights: { accent: "#C2185B", accentInk: "#FFFFFF", glow: "#FFB36B", label: "Festive" },
};

// Seeded random so scenes look the same on every load.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const f = (n) => Math.round(n * 10) / 10;

function pine(x, y, h, color, snow) {
  const w = h * 0.55;
  const tiers = [0, 0.3, 0.58].map((t, i) => {
    const top = y - h + t * h, base = top + h * (0.48 - i * 0.04), half = w * (0.55 + i * 0.22) / 2;
    const cap = snow ? `<path d="M${f(x)} ${f(top)} L${f(x + half * 0.45)} ${f(top + (base - top) * 0.45)} Q${f(x)} ${f(top + (base - top) * 0.55)} ${f(x - half * 0.45)} ${f(top + (base - top) * 0.45)}Z" fill="${snow}"/>` : "";
    return `<path d="M${f(x)} ${f(top)} L${f(x + half)} ${f(base)} L${f(x - half)} ${f(base)}Z" fill="${color}"/>${cap}`;
  }).join("");
  return `<rect x="${f(x - h * 0.03)}" y="${f(y - h * 0.12)}" width="${f(h * 0.06)}" height="${f(h * 0.14)}" fill="#3B2A22"/>${tiers}`;
}

function palm(x, y, h, color, lean = 1) {
  const top = [x + lean * h * 0.18, y - h];
  const trunk = `<path d="M${x} ${y} Q${f(x + lean * h * 0.05)} ${f(y - h * 0.5)} ${f(top[0])} ${f(top[1])}" stroke="${color}" stroke-width="${f(h * 0.045)}" fill="none" stroke-linecap="round"/>`;
  const fronds = [-150, -115, -80, -45, -10, 25].map((a) => {
    const rad = (a * Math.PI) / 180, len = h * 0.42;
    const ex = top[0] + Math.cos(rad) * len, ey = top[1] + Math.sin(rad) * len * 0.6 + len * 0.25;
    const cx = top[0] + Math.cos(rad) * len * 0.5, cy = top[1] + Math.sin(rad) * len * 0.5 - len * 0.12;
    return `<path d="M${f(top[0])} ${f(top[1])} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}" stroke="${color}" stroke-width="${f(h * 0.05)}" fill="none" stroke-linecap="round"/>`;
  }).join("");
  return trunk + fronds;
}

function christmas() {
  const r = rng(7);
  const stars = Array.from({ length: 70 }, () => `<circle cx="${f(r() * 1600)}" cy="${f(r() * 420)}" r="${f(0.6 + r() * 1.4)}" fill="#fff" opacity="${f(0.3 + r() * 0.6)}"/>`).join("");
  const farPines = Array.from({ length: 26 }, (_, i) => pine(30 + i * 62 + r() * 20, 600 - Math.sin(i / 3) * 18 + r() * 10, 50 + r() * 30, "#30506E", "#C9D6EC")).join("");
  const midPines = [140, 230, 1180, 1290, 1390, 1480].map((x, i) => pine(x, 720 - (i > 1 ? 40 : 0) + r() * 10, 140 + r() * 60, "#1F4D3A", "#F2F6FC")).join("");
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101B45"/><stop offset=".45" stop-color="#34488A"/><stop offset=".72" stop-color="#9C9CCB"/><stop offset="1" stop-color="#EBDDE8"/></linearGradient>
      <radialGradient id="sc-moon"><stop offset="0" stop-color="#FFF6E0" stop-opacity=".9"/><stop offset="1" stop-color="#FFF6E0" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sc-sky)"/>
    ${stars}
    <circle cx="1230" cy="210" r="190" fill="url(#sc-moon)"/>
    <circle cx="1230" cy="210" r="58" fill="#FFF6E0"/>
    <path d="M0 620 C260 560 520 610 820 590 C1120 570 1330 530 1600 570 V1000 H0Z" fill="#A9B8DA"/>
    ${farPines}
    <path d="M0 740 C320 640 640 720 960 700 C1220 684 1420 640 1600 660 V1000 H0Z" fill="#DDE6F4"/>
    <g transform="translate(560 690)"><rect x="0" y="-60" width="120" height="70" fill="#6B3A2A"/><path d="M-14 -58 L60 -112 L134 -58Z" fill="#F6F9FE"/><rect x="22" y="-40" width="26" height="24" fill="#FFC94A"/><rect x="72" y="-40" width="26" height="24" fill="#FFC94A"/><circle cx="60" cy="-28" r="90" fill="#FFC94A" opacity=".12"/></g>
    ${midPines}
    <path d="M0 880 C420 790 900 900 1600 790 V1000 H0Z" fill="#F7FAFE"/>
  </svg>`;
}

function newYear() {
  const r = rng(11);
  const stars = Array.from({ length: 90 }, () => `<circle cx="${f(r() * 1600)}" cy="${f(r() * 520)}" r="${f(0.5 + r() * 1.3)}" fill="#fff" opacity="${f(0.25 + r() * 0.6)}"/>`).join("");
  let x = 0, city = "", windows = "";
  while (x < 1600) {
    const w = 40 + r() * 70, h = 90 + r() * 230;
    city += `<rect x="${f(x)}" y="${f(780 - h)}" width="${f(w)}" height="${f(h + 40)}" fill="#151036"/>`;
    for (let wy = 780 - h + 14; wy < 760; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) {
      if (r() > 0.62) windows += `<rect x="${f(wx)}" y="${f(wy)}" width="6" height="9" fill="#FFD27A" opacity="${f(0.5 + r() * 0.5)}"/>`;
    }
    x += w + 4 + r() * 10;
  }
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#090824"/><stop offset=".5" stop-color="#2A1A5E"/><stop offset=".8" stop-color="#7A2E6E"/><stop offset="1" stop-color="#E07A5F"/></linearGradient>
      <radialGradient id="sc-haze" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#FF9E6B" stop-opacity=".45"/><stop offset="1" stop-color="#FF9E6B" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sc-sky)"/>
    ${stars}
    <rect width="1600" height="1000" fill="url(#sc-haze)"/>
    ${city}${windows}
    <path d="M0 800 C400 760 800 810 1200 780 C1400 765 1500 770 1600 760 V1000 H0Z" fill="#100B2A"/>
    <path d="M0 900 C500 850 1000 920 1600 860 V1000 H0Z" fill="#0A071D"/>
  </svg>`;
}

function pongal() {
  const r = rng(5);
  const rows = Array.from({ length: 16 }, (_, i) => {
    const y = 760 + i * 18;
    return `<path d="M${-50 + i * 10} ${y} C400 ${y - 60 - i * 2} 900 ${y + 20} 1650 ${y - 120 + i * 4}" stroke="#A7CB5E" stroke-width="2" fill="none" opacity="${f(0.35 + i * 0.03)}"/>`;
  }).join("");
  const palms = [90, 210, 330, 1330, 1450, 1540].map((px, i) => palm(px, 640 + r() * 20, 170 + r() * 80, "#4E6A2C", i % 2 ? 1 : -1)).join("");
  const canes = Array.from({ length: 9 }, (_, i) => {
    const cx = 1420 + i * 22, h = 300 + r() * 120, y = 1000;
    return `<rect x="${cx}" y="${f(y - h)}" width="10" height="${f(h)}" rx="5" fill="${i % 2 ? "#6B8F2E" : "#7DA33A"}"/>`
      + Array.from({ length: 6 }, (_, k) => `<rect x="${cx}" y="${f(y - h + 30 + k * 48)}" width="10" height="3" fill="#3F5F1E"/>`).join("")
      + `<path d="M${cx + 5} ${f(y - h)} C${cx - 40} ${f(y - h - 60)} ${cx - 70} ${f(y - h - 40)} ${cx - 90} ${f(y - h - 20)}" stroke="#5E9A33" stroke-width="7" fill="none" stroke-linecap="round"/>`
      + `<path d="M${cx + 5} ${f(y - h)} C${cx + 40} ${f(y - h - 70)} ${cx + 60} ${f(y - h - 50)} ${cx + 80} ${f(y - h - 30)}" stroke="#7DB342" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  }).join("");
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6B66A"/><stop offset=".45" stop-color="#FAD9A6"/><stop offset=".75" stop-color="#FFF0D6"/><stop offset="1" stop-color="#FFF6E6"/></linearGradient>
      <radialGradient id="sc-sun"><stop offset="0" stop-color="#FFC24A" stop-opacity=".85"/><stop offset="1" stop-color="#FFC24A" stop-opacity="0"/></radialGradient>
      <linearGradient id="sc-hill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9CC456"/><stop offset="1" stop-color="#4F7E28"/></linearGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sc-sky)"/>
    <circle cx="1120" cy="430" r="330" fill="url(#sc-sun)"/>
    <circle cx="1120" cy="430" r="110" fill="#FFB547"/>
    <path d="M0 650 C300 600 600 630 900 610 C1200 590 1400 600 1600 590 V1000 H0Z" fill="#C2D38F"/>
    ${palms}
    <path d="M0 720 C300 680 640 700 980 690 C1260 682 1460 660 1600 650 V1000 H0Z" fill="#A5C468"/>
    <path d="M0 1000 V860 C300 780 700 700 1100 690 C1350 684 1500 700 1600 720 V1000Z" fill="url(#sc-hill)"/>
    ${rows}
    ${canes}
  </svg>`;
}

function festive() {
  const r = rng(3);
  let houses = "", x = 0;
  while (x < 1600) {
    const w = 70 + r() * 60, h = 60 + r() * 50, y = 790 - (r() * 20);
    houses += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h + 60)}" fill="#2A0A22"/><path d="M${f(x - 8)} ${f(y - h)} L${f(x + w / 2)} ${f(y - h - 36)} L${f(x + w + 8)} ${f(y - h)}Z" fill="#2A0A22"/>`;
    if (r() > 0.3) houses += `<rect x="${f(x + w * 0.3)}" y="${f(y - h + 18)}" width="14" height="18" fill="#FFB74A"/><circle cx="${f(x + w * 0.3 + 7)}" cy="${f(y - h + 27)}" r="30" fill="#FFB74A" opacity=".12"/>`;
    x += w + 10 + r() * 30;
  }
  const bulbs = Array.from({ length: 34 }, (_, i) => {
    const t = i / 33, bx = t * 1600, by = 70 + 4 * 120 * t * (1 - t);
    return `<circle cx="${f(bx)}" cy="${f(by + 10)}" r="22" fill="#FFC46B" opacity=".18"/><circle cx="${f(bx)}" cy="${f(by + 10)}" r="6" fill="${["#FFD27A", "#FF8FB1", "#FFB74A"][i % 3]}"/>`;
  }).join("");
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22072A"/><stop offset=".4" stop-color="#6E1B4C"/><stop offset=".72" stop-color="#D9643A"/><stop offset="1" stop-color="#F6B26B"/></linearGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sc-sky)"/>
    <path d="M0 70 Q800 550 1600 70" stroke="#3A1430" stroke-width="2" fill="none"/>
    ${bulbs}
    <path d="M0 700 C300 650 600 690 900 670 C1200 650 1400 660 1600 650 V1000 H0Z" fill="#4A1236"/>
    ${houses}
    <path d="M0 860 C500 800 1000 880 1600 820 V1000 H0Z" fill="#1E0618"/>
  </svg>`;
}

const BUILDERS = { snow: christmas, fireworks: newYear, kolam: pongal, lights: festive };
const cache = {};
// Each scene gets its own id prefix so two can be on the page during a crossfade.
export function sceneSvg(theme) {
  const key = BUILDERS[theme] ? theme : "snow";
  return (cache[key] ||= BUILDERS[key]().replaceAll("sc-", `sc${key}-`));
}

// Which festival is "now" when the person leaves the occasion on Auto.
export function seasonalTheme(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  if (m === 12 && d <= 26) return "snow";
  if ((m === 12 && d > 26) || (m === 1 && d <= 5)) return "fireworks";
  if (m === 1 && d <= 20) return "kolam";
  return "lights";
}
