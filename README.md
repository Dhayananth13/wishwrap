# Wishwrap

![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3)
![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1)

**Wishes in the language they grew up with.** Speak or type your message in English, Tamil, Hindi, Telugu, Kannada or Malayalam. Wishwrap writes an animated festival card with music, in one language, in English plus Tamil, Hindi, Telugu, Kannada or Malayalam, and you send it on WhatsApp in one tap. It opens like a real envelope.

Built for **Merry Shipmas 2026** (NERDCONF). Main Challenge: **Fetch.ai, "Get your agent hired"**. Power-Up: **Nebius, "Run it on open models"**.

| | |
|---|---|
| Live app | https://wishwrap.vercel.app |
| Code | https://github.com/Dhayananth13/wishwrap |
| Chat on ASI:One | _add your shared ASI:One chat link_ |
| Agentverse agent | **Wishwrap** · address `agent1q…` _(paste after creating the agent)_ |
| Demo video | _add link_ |
| Team | _name 1_, _name 2_ |

## How it works
```
Browser ──POST /api/greet──▶ Vercel function ──▶ Nebius Token Factory (open model)
ASI:One ──Chat Protocol──▶ Wishwrap agent (Agentverse) ──▶ same /api/greet
Recipient ──opens /c.html#<card>──▶ static page, no server call
```
- **Agent (Fetch.ai):** `agent/agent.py`, a hosted Agentverse agent using the Agent Chat Protocol with its manifest published, so ASI:One can find it. Ask it for a card in plain words. It replies with the greeting, a link to the animated card and a WhatsApp share link. Follow-ups like "now in Hindi" or "make it funnier" revise the last card.
- **Open models (Nebius):** greetings are written by open models on Nebius Token Factory (Llama 3.3 70B, then Qwen3 235B, then gpt-oss-120b if a model is unavailable).
- **No database:** the whole card lives in the link's `#fragment`, so Wishwrap stores nobody's message. Only photos people choose to add are stored, in Vercel Blob.

## Run locally
```bash
npm run dev          # http://localhost:3000, mock mode without a key
NEBIUS_API_KEY=... npm run dev   # real greetings
npm test             # JS unit tests
python3 -m unittest tests/agent_test.py   # agent tests (pip install uagents)
```

## Deploy
1. **Nebius:** create an API key at tokenfactory.nebius.com.
2. **Vercel:** import this repo (Framework preset "Other"), add the env var `NEBIUS_API_KEY`. Then in the project go to **Storage → Create → Blob**, and connect it to this project (this adds `BLOB_READ_WRITE_TOKEN` for photo uploads). Deploy. Check `https://wishwrap.vercel.app/api/health` shows `"nebiusKeySet": true`.
3. **Agentverse:** Agents → Create a hosted agent named **Wishwrap**. Paste `agent/agent.py` into the Build tab, set `GREET_API_URL` to `https://wishwrap.vercel.app/api/greet`, then Start. Add the README (with the badges above) to the agent's profile.
4. **ASI:One:** search for Wishwrap (or open it from Agentverse) and send "Christmas card for Amma from Priya in Tamil". Share that chat link in the table above.
5. Put the Agentverse or ASI:One link in `assets/config.js` (`agentUrl`) and redeploy, so the web page shows the chat option.

**Card illustrations:** the cards use the illustrations generated in our Google Stitch project, loaded from Stitch's image host. To ship your own copies (recommended before judging), save the four images into `assets/cards/` as `christmas.jpg`, `newyear.jpg`, `pongal.jpg`, `festive.jpg` (open each link in `assets/card-art.js` and save it), then set `localCardArt: true` in `assets/config.js`. If an image can't load, the card shows the built-in drawn art.

Optional env vars: `NEBIUS_MODEL` (comma-separated model ids to try), `PUBLIC_BASE_URL` (forces the host used in share links).

## Tools and prior work (declared per the event Terms)
- Everything in this repo was built during Merry Shipmas, starting Sat 12 Dec 2026.
- AI tools: Claude (planning, code and docs), Google Stitch (card and recipient-screen designs and illustrations), open models on Nebius Token Factory (greeting text at runtime).
- Services: Vercel, Fetch.ai Agentverse and ASI:One, Google Fonts (Rozha One, Hind, Catamaran, Hind Guntur, Noto Sans Kannada, Manjari; SIL Open Font License).
- One code library: `@vercel/blob` for photo storage. The agent uses `uagents` and `requests` provided by Agentverse.

## Docs
Product and technical decisions are in [`docs/`](docs): PRD, design system, architecture, data, security, code style, testing and API. Agent instructions are in [`AGENTS.md`](AGENTS.md). Shipped versions are listed in [`CHANGELOG.md`](CHANGELOG.md).
