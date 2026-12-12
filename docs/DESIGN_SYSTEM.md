# Design System

## 0. Page design (current)
Reference: the "AI Video Generator Landing Page" shot by Kris Anfalova on Dribbble, adapted to Wishwrap's festivals.
- Frame: the page is a full-bleed festival scene inside a 34px-radius frame with a soft white border, 14px from the window edge.
- Festival scenes (assets/scenes.js, static SVG), switched by the occasion dock with a 0.9s crossfade:
  - Christmas: night sky, moon, snowy hills, pines, a lit cabin; falling snow.
  - New Year: violet night, city skyline with lit windows, horizon glow; fireworks.
  - Pongal: sunrise, big sun, green paddy hills, coconut palms, sugarcane; drifting marigold petals.
  - Festive: dusk sky, string lights, village houses with lit windows; bokeh.
- Accent per festival (buttons, headline accent, logo, avatars): Christmas #C8323C, New Year #6A3FD1, Pongal #D9690B, Festive #C2185B. Dark UI: #111111.
- Left: white hero panel (26px radius) with nav (logo, How it works, Make a card), headline "Say it ✦in your language, we'll wrap it in a card." (Inter Tight 700, tight tracking, accent phrase with sparkle), pill CTA "Speak your wish" with a white round mic icon, "See a sample card" link, six script bubbles.
- Right, floating over the scene: the live card preview stacked on a frosted back card with a festival badge; the "Your wish" brief card (input, photo, details, speak-language, mic, send) with a round accent avatar; share actions; the occasion dock (Christmas, New Year, Pongal, Festive, Auto).
- Phones: panel, then Your wish, dock, share actions, card.
- UI type: Inter Tight. Cards keep their own festive type (Rozha One and script fonts).
- Auto occasion follows the date: Christmas to 26 Dec, New Year to 5 Jan, Pongal to 20 Jan, then Festive.
- The card page uses the same scene for the card's festival, with the logo and music toggle as white pills.
- The envelope is in the card's language too (name, or "A card for you", and "Tap to open").

## 0b. Card and card page (current)
Source: Google Stitch project "Wishwrap Festive" (5 screens), exported as HTML; tokens copied from its Tailwind config.
- Card: 350 px wide, 16 px radius, tilted (`perspective(1200px) rotateY(-2deg) rotateZ(-1deg)`), deep two-layer shadow, 1 px border in the frame colour at 75%, inner frame inset 8 px at 35%, four ornate corner flourishes.
- Textures: Christmas and New Year gold emboss dots (16 px), Festive silk weave (18 px), Pongal kolam-dot outer border (12 px) around a rice-cream inner panel with a 2 px burnt-orange border and kolam-dot corners.
- Illustration: top 224 px (216 px on Pongal), image cover-fitted, slow drift, a 64 px fade into the paper, a few twinkles. Images come from Stitch (assets/card-art.js); a local copy in /assets/cards/ is used first when `localCardArt` is on; the drawn SVG (art.js) is the last fallback.
- Row: festival emblem (bauble, party popper, sugarcane, diya) left, occasion label right, 12 px.
- Type: greeting and body 15/24 Hind 500 (Catamaran for Tamil, Manjari 400 for Malayalam); title 30/38 Rozha One for English and Hindi, 24/32 at 800 for Tamil, Telugu, Kannada, 700 for Malayalam; sign-off right-aligned in the title colour.
- Colours: Christmas paper #0F3D2E / gold #E8B84A / cream #FFF4DC; New Year #13153A / gold; Pongal #FFF1C9 / burnt orange #B8430E / dark brown #3B200B; Festive #3B0A1E / marigold #F6A21E.
- Card page backgrounds: Christmas #1B1F4B→#0E1236 with snow; New Year #22103A→#120721 with gold, pink and green glows and fireworks; Pongal #5C2906→#C9760B with a faint rice-cream kolam dot grid and petals; Festive #290615→#120208 with golden bokeh. A soft glow sits behind the card.
- Top bar: "wishwrap" in Rozha One 26 px marigold with a 6 px pink (#E64980) dot; "Music on" outline pill.
- Dock: small pills (12 px): Share on WhatsApp (#3FB68B), Read aloud and Replay (outline, icons); "Make your own" marigold pill below.
- Envelope: 332 × 256 kraft cream #F2E2C4 with dot texture, dashed deckled rim, V-flap #EAD6B3 that folds open, 64 px 3D wax seal with an inner ring and the recipient's initial, name in the card's language (dark brown), hint below.

The sections below describe older tokens and are kept for history.

## 1. Design Direction
Style: Festive Indian poster meets night-sky stationery.
Mood: A letter that arrives at night with a marigold garland on it — warm, a little theatrical, never cluttered.
Design Principles:
- One memorable moment per screen: the sealed envelope opening on the card page; the greeting cycling through six scripts in the maker hero. Everything else is still.
- Scripts are first-class: Tamil, Devanagari, Telugu, Kannada and Malayalam get their own fonts and sizes, never a fallback.
- Phone first: every screen is designed at 360 px, then widened.

## 2. Brand
Brand Name: Wishwrap (lowercase "wishwrap" in the wordmark)
Logo: Wordmark in Rozha One, marigold on indigo, with a small wax-seal dot.
Brand Voice: Warm, plain, short. Sentence case. Says what a button does ("Write my card", "Share on WhatsApp").

## 3. Color Palette
Primary (marigold): #F6A21E
Secondary (rangoli pink): #E0457B
Background (indigo night): #1B1F4B
Surface (deep indigo): #262B63
Text on dark: #FDF7EA
Muted text on dark: #B9BBDA
Card paper: #FFF8EC
Card ink: #2A1E14
Border on dark: #3A3F80
Success (leaf): #3FB68B
Warning: #F6A21E
Error: #FF8A8A (on dark)

Theme backgrounds: snow #1B1F4B → #0E1236; fireworks #22103A; kolam #E9871B → #C4520F; lights #0F3B3F → #082224.

## 4. Typography
Heading Font: Rozha One (Indian Type Foundry; Latin + Devanagari)
Body Font: Hind (ITF; Latin + Devanagari)
Scripts: Catamaran (Tamil), Hind (Devanagari), Hind Guntur (Telugu), Noto Sans Kannada, Manjari (Malayalam)
H1: clamp(2.4rem, 7vw, 4.2rem) / 400 / 1.02
H2 (card title): clamp(1.7rem, 5vw, 2.4rem) / 400 / 1.1
Body: 1.0625rem / 400 / 1.55 (scripts 1.7)
Small: 0.875rem / 500 / 1.4
No all-caps labels. No accenting single words.

## 5. Spacing
Base Unit: 4px
Spacing Scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96

## 6. Border Radius
Small: 8px (inputs)
Medium: 14px (panels)
Large: 4px (the card itself — paper has sharp-ish corners)
Pill: 999px (chips, buttons)

## 7. Shadows
Card: 0 30px 60px -20px rgba(8, 6, 30, .65), the only real shadow
Everything else flat.

## 8. Buttons
Primary: marigold fill, indigo text, pill, 48px min height.
Secondary: transparent, 1.5px #FDF7EA outline.
WhatsApp share: leaf green fill (#3FB68B), indigo text.
Disabled: 45% opacity, no pointer.
Loading: label changes to "Writing your card…", button disabled.

## 9. Inputs
Default: Surface fill, 1px border #3A3F80, 8px radius, 48px height.
Focus: 2px marigold outline, 2px offset.
Error: border #FF8A8A plus message under the field.
Placeholder: muted text, real example ("Amma").
Choice fields (occasion, language, tone) are chip radio groups.

## 10. Cards
The card face: paper #FFF8EC, 4px radius, padding 28–40px, a 2px inner frame in the theme accent, card shadow above.

## 10b. Festival cards
Each occasion has its own card paper, ink and animated illustration (assets/art.js). The illustration sits at the top, full width; text below.
| Occasion | Card paper | Title / accent | Illustration and motion |
|---|---|---|---|
| Christmas (snow) | pine green #0F3D2E | gold #E8B84A | pine garland with berries; red, gold and cream baubles swinging; falling snow; twinkling stars |
| New Year (fireworks) | navy #13153A | gold foil gradient | "2027" in gold foil; firework bursts; falling confetti |
| Pongal / Sankranti (kolam) | rice cream #FFF1C9 | burnt orange #B8430E | rising sun with slowly turning rays; crossed sugarcane; clay pongal pot with turmeric leaves and kolam lines, rice boiling over with rising bubbles |
| Festive greetings (lights) | maroon #3B0A1E | marigold #F6A21E | thoranam of mango leaves and marigolds, swaying; three diyas with flickering flames and glow |

## 10c. Voice input
Mic button: rangoli pink pill, white mic icon, label "Speak". While listening: inverted colours, label "Stop", pulsing ring. Speak-language select sits beside it, options written in their own script.

## 10d. Card audio
Music toggle: small outline pill top right of the card page, music-note icon, "Music on" / "Music off". Read aloud: ghost button in the action row; inverted while reading, label "Stop reading".
Music is background level and loops seamlessly; each festival has its own instrument palette (see PRD Feature 2b).

## 11. Navigation
Header: wordmark only, left. No nav — one-page app.
Mobile: same.

## 12. States
Loading: button label + subtle shimmer on preview area.
Empty: hero sample card is the empty state of the preview.
Error: plain sentence saying what failed and what to do, plus "Try again".
Success: preview slides in with share actions.

## 13. Icons
Inline SVG only (WhatsApp glyph, link, replay). 20px, filled.

## 14. Responsive Design
Mobile <640px: single column, form then preview.
Tablet 640–1023px: single column, wider card.
Desktop ≥1024px: two columns — form left (max 480px), live preview right.

## 15. Accessibility
- Semantic HTML, labelled inputs, fieldsets for chip groups
- Contrast ≥ 4.5:1 for text
- Visible focus rings
- prefers-reduced-motion: no canvas animation, no envelope animation
- `lang` attribute on native-script text
