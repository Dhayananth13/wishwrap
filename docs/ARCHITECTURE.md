# Architecture

## 1. System Overview
Wishwrap has two front doors and one brain.
- Web: a static site on Vercel (maker page + card page).
- Chat: a Fetch.ai agent hosted on Agentverse, reachable from ASI:One.
Both call one serverless API (`/api/greet`) that asks an open model on Nebius Token Factory to write the greeting. Cards are not stored: the whole card is encoded in the link's `#fragment`.

## 2. Architecture Pattern
Pattern: Serverless + static site + hosted agent
Reason: Seven-day build, zero ops, free tiers, no database to secure. The Nebius key lives in one place (Vercel env).

## 3. Technology Stack
Frontend: Plain HTML/CSS + ES modules (no framework, no build step)
Backend: Vercel Node.js serverless functions (Node ≥18, built-in fetch)
Database: None (v1, v2)
Authentication: None for users (public app)
Storage: Card data in URL fragment; sender photos in Vercel Blob (public, unguessable names)
Hosting: Vercel (web + API); Agentverse (agent)
AI: Nebius Token Factory, OpenAI-compatible chat completions; open models (Qwen3 30B → Gemma 3 27B → gpt-oss-120b fallback)
Agent framework: uAgents + Agent Chat Protocol (uagents_core.contrib.protocols.chat)
Analytics: one JSON log line per card in Vercel logs
Speech: browser Web Speech API (SpeechRecognition / webkitSpeechRecognition), India locales
Other Services: Google Fonts; WhatsApp `wa.me` share links

## 4. System Components
### Frontend
- index.html — maker form, preview, share actions
- c.html — card page (envelope, card face, themed background)
- assets/card.js — decode card, render card face, page background animations
- assets/art.js — festival illustrations (static SVG) for the card header
- assets/card-art.js — card illustration sources (local copy, Stitch-hosted image)
- assets/scenes.js — festival page scenes (static SVG), accent colours, date-based Auto festival
- assets/sound.js — synthesized festival music (Web Audio) and read-aloud (speechSynthesis)
### Backend
- api/greet.js — validate input, rate-limit, call Nebius (with Gemini fallback), return { card, url }
- api/art.js — generate custom-styled festival card illustrations via Gemini (`gemini-3.1-flash-lite-image`) and store them alongside card photos
- lib/art.js — style prompt builder, Gemini image client call, and image magic-byte validation
- api/health.js — key present? which models?
- api/upload.js — validate and store a card photo in Vercel Blob
- lib/photo.js — photo type/size/magic-byte checks and the allow-list for photo URLs
- api/linq.js — Linq webhook: verify, dedupe, echo filter, 200 at once, then typing → card → 2 replies (waitUntil)
- api/brain.js — the same text conversation for the web tester; api/turns.js — redacted live mirror
- lib/linq.js (verify, normalise both payload versions, send, typing, recent messages) · lib/brain.js (conversation) · lib/mirror.js (redaction, turns in Blob under mirror/) · lib/telemetry.js (hashed outside users)
- lib/greet.js — prompt, parsing, clamping, model fallback, encoding (pure, testable)
### Agent
- agent/agent.py — Chat Protocol handler, calls /api/greet, formats reply, remembers last request per sender (ctx.storage) for revisions

## 5. Architecture Diagram
```
Browser ──POST /api/greet──▶ Vercel function ──▶ Nebius Token Factory (open model)
   ▲                              │
   └──── { card, url } ◀──────────┘
ASI:One ─Chat Protocol─▶ Agentverse agent ──POST /api/greet (source=asi1)──▶ same function
Recipient ──GET /c.html#<card>──▶ static page (no API call; photo loads from Vercel Blob)
Browser ──POST /api/upload (resized JPEG)──▶ Vercel function ──▶ Vercel Blob
Phone ──text──▶ Linq ──webhook POST /api/linq──▶ Vercel function ──▶ Nebius ──▶ Linq ──2 replies──▶ Phone
```

## 6. Data Flow (make a card)
1. User submits the form
2. Frontend checks a name/occasion/note exists
3. POST /api/greet
4. API normalises input, applies rate limit
5. API builds prompt, calls Nebius (fallback across models)
6. Model JSON is parsed and clamped to allowed values
7. API returns card + share URL; logs `event: card`
8. UI shows preview and share actions

## 7. Project Structure
```
api/        serverless functions
lib/        shared server logic (pure functions)
assets/     browser modules and styles
agent/      Agentverse hosted agent (Python)
docs/       this documentation
tests/      node:test unit tests + python agent tests
index.html  maker
c.html      card page
dev-server.js  local server (mock mode without a key)
```

## 8. Dependency Rules
- Browser code never calls Nebius and never sees the key.
- lib/ has no Vercel- or HTTP-specific code; api/ is a thin wrapper.
- The agent only talks to /api/greet; it holds no secrets.
- Runtime dependencies: `@vercel/blob` (photo and mirror storage), `@vercel/functions` (`waitUntil`, so the Linq webhook answers 200 before it finishes the work), and `@google/genai` (server-side Gemini fallback when Nebius credits are exhausted or unavailable). Nothing else.

## 9. Key Technical Decisions
Decision: Card data in URL fragment, no database.
Context: Need shareable cards fast; storing personal messages adds privacy and ops cost.
Alternatives: Supabase/KV with short IDs.
Reason: Zero storage, nothing to leak, links work forever. Cost: long URLs (acceptable in WhatsApp).

Decision: Designed animated themes instead of AI images.
Context: Nebius retired text-to-image on Apr 13, 2026.
Reason: Keeps everything on Nebius open models; motion design is the team's strength.

Decision: Agent calls our API instead of Nebius directly.
Reason: One key, one prompt, one rate limiter; same card quality in web and chat.

## 10. Performance Considerations
- Card page is static; first paint < 1.5 s on 4G.
- API timeout 25 s per model; agent timeout 45 s.

## 11. Scalability Considerations
- Serverless scales automatically; Nebius rate limits are the ceiling.
- In-memory rate limiter is best-effort only.

## 12. Failure Scenarios
- Nebius model retired → next model in list; set NEBIUS_MODEL to override.
- Nebius down / all fail → API 502 "The card writer is busy. Please try again."; UI shows retry; agent replies with a retry message.
- Bad model JSON → treated as failure for that model, next model tried.
- Corrupt card link → card page shows "This card link is incomplete".
