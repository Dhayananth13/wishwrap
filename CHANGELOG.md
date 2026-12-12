# Changelog

Each shipped version gets an entry. Merry Shipmas scores progress across versions and changes made from peer feedback.

## v1.3 — Sat 12 Dec 2026 — Custom card art styles
- Added a "Card art style" description input with quick-pick style presets (Watercolor, Madhubani, 3D clay, Gold foil, Kalamkari, Paper cut) and instant "Paint style" preview in the maker
- Added server-side custom card illustration generation (`POST /api/art`, `lib/art.js`) powered by Gemini (`gemini-3.1-flash-lite-image`), stored securely and embedded in shareable `/c.html#...` card links
- Validated custom artwork URLs across server (`lib/greet.js`) and client (`assets/card.js`) with graceful fallback to default festival illustrations and added `tests/art.test.js`

## v1.2.2 — Sat 12 Dec 2026 — Quality, security, efficiency & accessibility audit
- Hardened local server file serving and API dispatch with strict public allow-lists, request body size caps, host/protocol validation (`safeBaseUrl`), security response headers (`nosniff`, `no-store`, `no-referrer`), and updated transitive dependencies (`zod >= 4.6.7`, zero audit advisories)
- Improved efficiency: paused background canvas animations while tabs are hidden, bounded/pruned in-memory rate-limit tracking, and released image bitmaps and photo object URLs cleanly
- Improved WCAG 2.1 AA accessibility: added skip link, `<main>` and `<footer>` landmarks, keyboard focus indicators, darker AA-compliant contrast on light and dark backgrounds, polite/alert live regions, non-blocking clipboard fallback, and envelope `aria-hidden`/`tabIndex` management
- Expanded automated tests (`tests/audit.test.js`) and added `npm run lint` and `npm run build` scripts

## v1.2.1 — Sat 12 Dec 2026 — Reliability & full-card translation fixes
- Guarded card generation, theme switching and card rendering against missing/malformed responses (`Cannot read properties of undefined (reading 'theme')`) and prototype keys
- Enforced complete native-script translation across every field on the card (`to`, `from`, `title`, `message`), localized fallback titles, and wired the toolbar language dropdown to typed wishes as well as voice input
- Updated default Nebius open models to active models (`Qwen/Qwen3-30B-A3B-Instruct-2507`, `google/gemma-3-27b-it`, `openai/gpt-oss-120b`), added automatic server-side Gemini (`gemini-4-hydrogen`) fallback when Nebius returns `402` or is unavailable, and fixed local dev photo URLs across proxied origins

## v1.2 — Sat 12 Dec 2026 — Wishwrap Text (Linq)
- Text the Wishwrap number and get your card back in the thread: the card text, then the animated card link; reply "now in Hindi" or "make it funnier" to revise
- Works in family group chats when a message names Wishwrap
- "Text Wishwrap" one-tap buttons on the site (sms: link with START) for +1 (949) 283-1032
- Try the text conversation on the site without a phone, and see the last 5 messages live, with numbers and emails removed
- Verified webhooks (Standard Webhooks), replies in 2 messages within 15 s, privacy-safe user counting for judging

## v1.1 — Sat 12 Dec 2026 — Live audit fixes
- Card illustrations load at 800 px from Stitch (were 512 px and soft on phones)
- Agent points at the live API (https://wishwrap.vercel.app/api/greet)
- `/api/health` also reports whether photo storage (Vercel Blob) is connected
- Agent profile README for Agentverse with the Innovation Lab and hackathon badges
- README links to the live app and code

## v1 deploy — Sat 12 Dec 2026
- Checked before deploy: 18/18 JS tests, 6/6 agent tests (Python 3.12 + uagents), maker and card pages at 390 px and 1280 px in mock mode, no console errors, broken-link page shows
- `.venv/` (local Python for agent tests) kept out of git and Vercel; `.claude/` kept out of Vercel

## v1 — Sat 12 Dec 2026 — Cards
- Voice input: speak your message in English, Tamil, Hindi, Telugu, Kannada or Malayalam (mixing is fine); occasion, language and tone are inferred, with optional fine-tuning
- Card designs from Google Stitch: tilted foil-framed cards with corner flourishes, festival textures (gold emboss, kolam-dot border, silk weave), Stitch illustrations, emblems and type; the card page, action dock and kraft envelope with 3D wax seal follow the Stitch screens
- New page design after a Dribbble landing-page reference: full-bleed festival scenes (snowy pines, New Year skyline, Pongal paddy fields, festive village lights) that switch with the occasion dock, a white hero panel, a floating "Your wish" card, and a stacked live preview; the card page uses the same scenes
- Your own photo: add a picture from your phone; it's resized in the browser (location data removed) and shown on the card as a framed print
- One language per card: title, message, names and labels all in the chosen language and script
- Card audio: festival music synthesized in the browser (Christmas bells, New Year sparkle, Pongal veena in raga Mohanam, temple bells), music toggle, and Read aloud in the card's language
- Festival cards: each occasion has its own animated illustration (Christmas baubles and garland, New Year 2027 fireworks, Pongal pot and sugarcane, marigold thoranam and diyas)
- Card maker: to/from, occasion (Christmas, New Year, Pongal/Sankranti, Season's greetings), card language (English, Tamil, Hindi, Telugu, Kannada or Malayalam), tone
- Greetings written by open models on Nebius Token Factory, with automatic fallback between models
- Card page: sealed envelope that opens into the card; four animated themes (snow, fireworks, kolam, lights); WhatsApp share; "Make your own"
- Wishwrap agent on Agentverse (Agent Chat Protocol), usable from ASI:One, with revisions ("now in Hindi")
- No database: the card lives in its link

## Planned
- v2 — My 2026 Wrapped: turn your year's highlights into an animated story
- v3 — Changes from peer feedback (2/2/1 gate)
