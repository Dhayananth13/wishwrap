# Code Style & Conventions

## 1. General Principles
- Readable over clever; small focused functions
- No frameworks or build step for the web app
- No runtime npm dependencies; Python agent uses only what Agentverse provides (uagents, requests)
- Reuse lib/greet.js and assets/card.js instead of duplicating logic

## 2. Naming
Functions: camelCase (JS), snake_case (Python)
Variables: camelCase (JS), snake_case (Python)
Constants: UPPER_SNAKE_CASE
Files: lowercase, short (greet.js, card.js)
API routes: /api/<verb-or-noun>, lowercase
CSS classes: kebab-case, component prefix (face-title, env-seal)

## 3. Folder Structure
See ARCHITECTURE.md §7. Browser code in assets/, server code in lib/ and api/, agent in agent/.

## 4. Imports
- ES modules everywhere (`"type": "module"`)
- Relative imports with file extensions

## 5. Components
Each page owns its markup; shared rendering lives in assets/card.js.

## 6. Functions
Pure functions in lib/ take inputs and return values; side effects (fetch, logging) at the edges (api/, agent handler).

## 7. Error Handling
Use: throw Errors with a `status` for HTTP mapping; catch in the API handler and return a plain user message.
Do not: leak model output, stack traces or keys to users.

## 8. Comments
Explain why (e.g. why model fallback, why fragment encoding). Don't restate code.

## 9. Logging
console.log one JSON line per card; console.error for failures without user text.

## 10. Formatting
Formatter: Prettier defaults (2 spaces, double quotes, semicolons) for JS; PEP 8 for Python.
Linter: none enforced during the event.
Type Checking: none (plain JS).

## 11. Do
- Keep changes focused; update docs when behaviour changes

## 12. Don't
- Add dependencies without a reason in ARCHITECTURE.md
- Use innerHTML with card data
