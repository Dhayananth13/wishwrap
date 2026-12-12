// Festival illustrations for the card header. Static SVG built here, never from card data.
// Animated with CSS classes in style.css: swing, twinkle, flake, burst, confetti, rise, spin, sway, flicker.

const r = (n) => Math.round(n * 10) / 10;

function star(x, y, s, cls = "twinkle", delay = 0, fill = "#FFE7A3") {
  return `<path class="${cls}" style="animation-delay:${delay}s" transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z"/>`;
}

function christmas() {
  const bauble = (x, len, grad, d, delay) => `
    <g class="swing" style="--d:${d}s;animation-delay:${delay}s">
      <line x1="${x}" y1="18" x2="${x}" y2="${len}" stroke="#E8B84A" stroke-width="1.2"/>
      <rect x="${x - 6}" y="${len - 4}" width="12" height="8" rx="2" fill="#E8B84A"/>
      <circle cx="${x}" cy="${len + 24}" r="24" fill="url(#ww-${grad})"/>
      <path d="M${x - 23} ${len + 22} Q${x} ${len + 34} ${x + 23} ${len + 22}" stroke="#FFF4DC" stroke-width="2" fill="none" opacity=".7"/>
      <path d="M${x - 20} ${len + 32} Q${x} ${len + 42} ${x + 20} ${len + 32}" stroke="#FFF4DC" stroke-width="1" stroke-dasharray="2 4" fill="none" opacity=".6"/>
    </g>`;
  const berries = [40, 120, 165, 250, 285, 360].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 24 : 18}" r="4.5" fill="#D8343F"/><circle cx="${x + 7}" cy="${i % 2 ? 27 : 21}" r="3.5" fill="#B0222C"/>`).join("");
  const flakes = Array.from({ length: 14 }, (_, i) => `<circle class="flake" style="animation-delay:${r(i * 0.45)}s;--x:${(i % 3) - 1}px" cx="${18 + i * 27}" cy="-6" r="${1.4 + (i % 3) * 0.6}" fill="#fff"/>`).join("");
  return `<svg class="art" viewBox="0 0 400 190" aria-hidden="true">
    <defs>
      <radialGradient id="ww-red" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF8A86"/><stop offset=".5" stop-color="#C8323C"/><stop offset="1" stop-color="#6E141B"/></radialGradient>
      <radialGradient id="ww-gold" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF1C2"/><stop offset=".5" stop-color="#E8B84A"/><stop offset="1" stop-color="#8A6418"/></radialGradient>
      <radialGradient id="ww-cream" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#EADBB8"/><stop offset="1" stop-color="#9F8758"/></radialGradient>
    </defs>
    ${flakes}
    ${bauble(92, 70, "red", 3.4, 0)}
    ${bauble(200, 104, "gold", 4.1, -1.2)}
    ${bauble(308, 58, "cream", 3.7, -0.6)}
    <path d="M-10 14 Q50 42 100 16 T200 16 T300 16 T410 16" stroke="#0A2A1F" stroke-width="26" fill="none" stroke-linecap="round"/>
    <path d="M-10 14 Q50 42 100 16 T200 16 T300 16 T410 16" stroke="#2E7A52" stroke-width="20" stroke-dasharray="1.5 4" fill="none"/>
    <path d="M-10 12 Q50 38 100 13 T200 13 T300 13 T410 13" stroke="#4FA06E" stroke-width="10" stroke-dasharray="1 6" fill="none"/>
    ${berries}
    ${star(150, 70, 1, "twinkle", 0)}${star(258, 150, 0.8, "twinkle", 0.7)}${star(40, 120, 0.9, "twinkle", 1.3)}${star(362, 112, 0.7, "twinkle", 0.4)}
  </svg>`;
}

function newYear() {
  const burst = (cx, cy, color, delay, size) => {
    const rays = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return `<line x1="${r(Math.cos(a) * size * 0.35)}" y1="${r(Math.sin(a) * size * 0.35)}" x2="${r(Math.cos(a) * size)}" y2="${r(Math.sin(a) * size)}"/>`;
    }).join("");
    return `<g transform="translate(${cx} ${cy})"><g class="burst" style="animation-delay:${delay}s" stroke="${color}" stroke-width="2.2" stroke-linecap="round">${rays}<circle r="2.5" fill="${color}" stroke="none"/></g></g>`;
  };
  const confetti = Array.from({ length: 18 }, (_, i) => {
    const colors = ["#E8B84A", "#E0457B", "#7FD8C3", "#FFF4DC"];
    return `<rect class="confetti" style="animation-delay:${r(i * 0.33)}s" x="${12 + i * 21.5}" y="-10" width="5" height="9" rx="1" fill="${colors[i % 4]}"/>`;
  }).join("");
  return `<svg class="art" viewBox="0 0 400 190" aria-hidden="true">
    <defs>
      <linearGradient id="ww-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1C2"/><stop offset=".45" stop-color="#E8B84A"/><stop offset=".7" stop-color="#FFE7A3"/><stop offset="1" stop-color="#A87C1E"/></linearGradient>
    </defs>
    ${burst(78, 58, "#E8B84A", 0, 46)}
    ${burst(322, 48, "#E0457B", -0.9, 40)}
    ${burst(205, 30, "#7FD8C3", -1.6, 30)}
    ${confetti}
    <text x="200" y="172" text-anchor="middle" font-family="Rozha One, Georgia, serif" font-size="128" fill="url(#ww-foil)" letter-spacing="2">2027</text>
    <text x="200" y="172" text-anchor="middle" font-family="Rozha One, Georgia, serif" font-size="128" fill="none" stroke="#FFF4DC" stroke-width=".8" opacity=".5" letter-spacing="2">2027</text>
    ${star(36, 150, 0.9, "twinkle", 0.3)}${star(368, 140, 1.1, "twinkle", 1)}
  </svg>`;
}

function pongal() {
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `<line x1="${r(200 + Math.cos(a) * 66)}" y1="${r(104 + Math.sin(a) * 66)}" x2="${r(200 + Math.cos(a) * 92)}" y2="${r(104 + Math.sin(a) * 92)}"/>`;
  }).join("");
  const cane = (rot) => {
    const nodes = Array.from({ length: 7 }, (_, i) => `<rect x="-5" y="${-150 + i * 24}" width="10" height="2.4" fill="#2F5A1E"/>`).join("");
    return `<g transform="translate(200 190) rotate(${rot})">
      <rect x="-5" y="-170" width="10" height="170" rx="4" fill="#6B8F2E"/>
      <rect x="-5" y="-170" width="3.5" height="170" rx="2" fill="#8DB544"/>${nodes}
      <path d="M0-168 C-22-196 -40-202 -58-200 C-34-190 -16-182 0-164Z" fill="#4E8A2A"/>
      <path d="M0-168 C16-200 30-210 46-212 C30-196 14-184 0-162Z" fill="#6BA73A"/>
    </g>`;
  };
  const potDots = [[176, 150], [188, 162], [200, 150], [212, 162], [224, 150], [200, 172]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#FFF1C9"/>`).join("");
  const bubbles = [182, 196, 210, 222, 190].map((x, i) => `<circle class="rise" style="animation-delay:${r(i * 0.5)}s" cx="${x}" cy="96" r="${2.5 + (i % 2)}" fill="#FFFFFF"/>`).join("");
  return `<svg class="art" viewBox="0 0 400 200" aria-hidden="true">
    <g class="spin" stroke="#F6A21E" stroke-width="4" stroke-linecap="round" opacity=".85">${rays}</g>
    <circle cx="200" cy="104" r="58" fill="#F6A21E"/>
    <circle cx="200" cy="104" r="58" fill="none" stroke="#FFD27A" stroke-width="3"/>
    ${cane(-24)}${cane(24)}
    <path d="M146 128 C136 158 148 196 200 196 C252 196 264 158 254 128 Z" fill="#B5532A"/>
    <path d="M146 128 C140 150 146 176 168 188" stroke="#D9773F" stroke-width="5" fill="none" opacity=".6"/>
    <path d="M160 156 Q180 142 200 156 T240 156" stroke="#FFF1C9" stroke-width="1.6" fill="none"/>
    <path d="M160 170 Q180 184 200 170 T240 170" stroke="#FFF1C9" stroke-width="1.6" fill="none"/>
    ${potDots}
    <rect x="160" y="114" width="80" height="16" rx="5" fill="#8E3A18"/>
    <path d="M160 122 C150 112 140 112 128 116 C140 120 150 124 160 128Z" fill="#3F8A2E"/>
    <path d="M240 122 C250 110 262 110 274 114 C262 120 250 124 240 128Z" fill="#3F8A2E"/>
    <path d="M150 116 C150 96 166 90 178 96 C184 82 204 80 212 92 C224 84 246 90 248 108 C252 112 252 116 250 118 L150 118Z" fill="#FFFFFF"/>
    <path d="M156 116 C152 126 156 134 160 136 C162 128 162 122 164 118Z" fill="#FFFFFF"/>
    <path d="M244 116 C250 126 246 136 240 138 C240 130 238 122 236 118Z" fill="#FFFFFF"/>
    ${bubbles}
  </svg>`;
}

function festive() {
  // Thoranam: mango leaves and marigolds on a string, with three diyas below.
  const pts = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12, x = t * 400, y = 8 + 4 * 34 * t * (1 - t);
    return [r(x), r(y)];
  });
  const items = pts.map(([x, y], i) => i % 2
    ? `<g transform="translate(${x} ${y})"><circle r="10" fill="#F08A12"/><circle r="7" fill="#F6A21E"/><circle r="3.2" fill="#C8580C"/></g>`
    : `<path transform="translate(${x} ${y})" d="M0 0 C9 12 8 34 0 44 C-8 34 -9 12 0 0Z" fill="#3F8A2E"/><path transform="translate(${x} ${y})" d="M0 2 L0 40" stroke="#6BA73A" stroke-width="1.2"/>`).join("");
  const diya = (x, delay) => `
    <g transform="translate(${x} 168)">
      <circle class="glow" style="animation-delay:${delay}s" cy="-22" r="26" fill="url(#ww-glow)"/>
      <path class="flicker" style="animation-delay:${delay}s" d="M0-38 C8-26 7-14 0-10 C-7-14 -8-26 0-38Z" fill="#FFC94A"/>
      <path class="flicker" style="animation-delay:${delay}s" d="M0-30 C4-23 4-16 0-13 C-4-16 -4-23 0-30Z" fill="#FFF4DC"/>
      <path d="M-34-8 Q0 26 34-8 Z" fill="#B5532A"/>
      <path d="M-34-8 Q0 4 34-8" stroke="#D9773F" stroke-width="3" fill="none"/>
      <circle cx="-14" cy="4" r="2" fill="#F6A21E"/><circle cx="0" cy="7" r="2" fill="#F6A21E"/><circle cx="14" cy="4" r="2" fill="#F6A21E"/>
    </g>`;
  return `<svg class="art" viewBox="0 0 400 190" aria-hidden="true">
    <defs><radialGradient id="ww-glow"><stop offset="0" stop-color="#FFC94A" stop-opacity=".75"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>
    <g class="sway">
      <path d="M0 8 Q200 144 400 8" stroke="#E8B84A" stroke-width="2" fill="none"/>
      ${items}
    </g>
    ${diya(110, 0)}${diya(200, -0.4)}${diya(290, -0.8)}
    ${star(60, 150, 0.7, "twinkle", 0.2)}${star(345, 150, 0.8, "twinkle", 0.9)}
  </svg>`;
}

export const ART = { snow: christmas, fireworks: newYear, kolam: pongal, lights: festive };
