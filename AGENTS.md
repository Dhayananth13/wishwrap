# AI Coding Agent Instructions

## 1. Project Context
Project: Wishwrap
Purpose: Animated bilingual festive cards (v1) and "My 2026 Wrapped" stories (v2), from the web or a Fetch.ai agent on ASI:One, written by open models on Nebius.
Primary Users: People in India sending wishes on WhatsApp; ASI:One users.
Event: Merry Shipmas (Dec 12–19, 2026). Project "Wishwarp" in the event app is entered in Linq "One Text Away" (Main Challenge) + Nebius "Run it on open models" (Power-Up). The Fetch.ai agent in agent/ is kept for a possible second entry.

## 2. Source of Truth
Before significant changes, read the relevant files in /docs:
PRD.md, DESIGN_SYSTEM.md, ARCHITECTURE.md, DATABASE.md, SECURITY.md, CODE_STYLE.md, TESTING.md, UX_FLOWS.md, API.md.
Do not contradict them without first naming the conflict.

## 3. General Rules
- Understand existing code before modifying it
- Reuse lib/greet.js and assets/card.js
- Follow the design system (palette, fonts, one motion moment per screen)
- Never expose NEBIUS_API_KEY; never render card data with innerHTML
- No new dependencies without updating ARCHITECTURE.md
- Do not invent business requirements; v2 scope is written into PRD.md before code

## 4. Planning
For non-trivial work: read docs → read code → list affected files → note API/data changes → list tests → short plan.

## 5. Implementation
Focused changes, existing patterns, preserve behaviour.

## 6. Validation
1. `npm test`
2. `python3 -m unittest tests/agent_test.py`
3. `npm run dev` and check both pages (390 px and 1280 px)
4. Review changed files

## 7. Documentation
Update docs when product behaviour, architecture, data shape, API contract or security rules change. Add a line to CHANGELOG.md for every shipped version (judges score progress across versions).

## 8. Conflict Handling
If requirements conflict, do not guess: name the conflict and ask.

## 9. Completion Criteria
Requirements met, tests pass, pages verified, no secrets, docs and CHANGELOG updated.
