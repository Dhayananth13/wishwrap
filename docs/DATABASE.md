# Database

## 1. Database Engine
Database: None in v1 and v2.
Hosting: n/a

## Why no database
A card is a small JSON object encoded (base64url) into the share link's `#fragment`. The fragment is never sent to the server, so viewing a card needs no lookup and Wishwrap keeps no copy of anyone's message.

## Card object (the only data shape)
| Field | Type | Allowed values |
|---|---|---|
| v | number | 1 |
| to | string | ≤ 40 chars, may be empty |
| from | string | ≤ 40 chars, may be empty |
| occasion | string | christmas, newyear, pongal, season |
| language | string | en, ta, hi, te, kn, ml (the one language of the whole card) |
| tone | string | warm, funny, poetic, formal |
| theme | string | snow, fireworks, kolam, lights (set from occasion) |
| title | string | ≤ 80 chars, in the card language |
| message | string | ≤ 600 chars, up to 5 lines, in the card language |
| emoji | string | 1–2 characters |
| photo | string, optional | Vercel Blob URL `https://<store>.public.blob.vercel-storage.com/cards/<name>` (or dev `/.uploads/cards/<name>`) only |
| art | string, optional | Custom generated card header illustration URL from `/api/art`, validated with the same allow-list as `photo` |

## Photo & custom art storage
Vercel Blob store, folder `cards/`. File name: base-36 time + 18 random hex chars + extension (not guessable; custom style art is prefixed `art-`). Public read, so the card page can show it without sign-in. No index or listing is exposed by the app. Retention: kept for the event; delete the `cards/` folder from the Vercel dashboard after the event if wanted.

## Agent storage
The agent stores one key per sender in Agentverse `ctx.storage`: `last:<sender>` → the last request text (≤ 600 chars), used only to apply revisions. No other data.

## Future
If v3 adds saved cards or counters, add a KV store and update this file first.
