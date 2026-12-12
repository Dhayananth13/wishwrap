# UX Flows

End-to-end user journeys, screen states, and edge-case behaviors for Wishwrap across web, text (Linq), and chat (ASI:One).

## 1. Flow Overview

| Flow | Entry Point | Primary Actor | Outcome |
|---|---|---|---|
| Create & share a card (web) | `/` | Family sender | Animated one-language card + WhatsApp share link |
| Speak a wish (voice) | `/` → Mic / "Speak your wish" | Mobile sender | Transcribed wish in Indian English or 5 Indian languages |
| Paint a custom card art style | `/` → Card art style | Family sender | Custom-styled festival illustration embedded in card & link |
| Attach a personal photo | `/` → Camera icon | Family sender | Exif-stripped framed print tucked onto the card |
| Open a received card | `/c.html#<card>` | Card recipient | Sealed envelope opens into card + music + Read aloud + "Make your own" |
| Text Wishwrap (Linq / Web tester) | `sms:` CTA or `#text` | iMessage / SMS / Web user | Card text + animated card link returned in thread, with revisions |
| Chat with agent (ASI:One) | ASI:One chat | Agentverse user | Card text + animated link + WhatsApp share link, with revisions |

---

## 2. Create & Share a Card (Web Maker — `/`)

1. **Landing & Live Preview**
   - Full-bleed festival scene loads for the current season (`Auto`), with a live tilted sample card on the right (below the form on phones <760 px).
   - Switching occasions in the bottom dock (`Christmas`, `New Year`, `Pongal / Sankranti`, `Festive greetings`, `Auto`) crossfades the scene, updates the page accent color, and updates the sample card.
2. **Compose the Wish**
   - User types who the card is for, who it's from, and any personal detail in `#prompt` (up to 600 chars), or opens **Details (optional)** to set `To`, `From`, `Card language`, and `Tone`.
   - Language dropdown in the toolbar selects the speaking/typing language (`English`, `தமிழ்`, `हिन्दी`, `తెలుగు`, `ಕನ್ನಡ`, `മലയാളം`).
3. **Generate**
   - Tapping the send button (`Write my card`) disables submission, shows a live status announcement (`Painting your custom card style…` if a style is entered, then `Writing your card…`), and dims the preview stack.
   - `POST /api/greet` returns `{ card, url, model }`.
4. **Preview & Share**
   - Card face animates into view in the chosen language and script (all fields localized: `Dear`, `title`, `message`, `With love`, occasion label).
   - Action row reveals:
     - **Share on WhatsApp**: opens `https://wa.me/?text=...` with the card title and shareable `/c.html#<hash>` link.
     - **Copy link**: copies the card URL (with non-blocking fallback if clipboard API is restricted).
     - **Open card**: opens the recipient envelope experience in a new tab.
5. **Edge & Error States**
   - Empty prompt and empty `To` → inline alert `"Say or type who the card is for first."` and focus returns to `#prompt`.
   - Network/API failure → inline alert with plain-language message and form re-enabled for immediate retry.

---

## 3. Speak a Wish (Voice Input)

1. User taps **"Speak your wish"** (hero CTA) or the round mic button in the brief toolbar.
2. Browser requests microphone permission (only on explicit tap) and transcribes via Web Speech API using the selected Indian locale (`en-IN`, `ta-IN`, `hi-IN`, `te-IN`, `kn-IN`, `ml-IN`).
3. Live interim + final transcript streams into `#prompt`; mic button toggles `aria-pressed="true"` with a pulsing ring.
4. User taps mic again to stop (or submits directly, which stops listening cleanly).
5. **Edge States**:
   - Unsupported browser → mic button hidden; hero CTA focuses `#prompt` and explains `"Voice input works in Chrome and Safari. You can type instead."`
   - Permission denied, no speech, no microphone, or network error → specific inline alert in `#status`.

---

## 4. Custom Card Art Style

1. User describes a visual style in **Card art style (optional)** (e.g., `"Watercolor with marigolds"`) or taps one of the quick-pick style presets (`Watercolor`, `Madhubani`, `3D clay`, `Gold foil`, `Kalamkari`, `Paper cut`).
2. **Option A — Instant Preview (`Paint style`)**:
   - Calls `POST /api/art` with `{ style, occasion, wish }`.
   - Applies the generated 3:2 illustration immediately onto the preview card (and updates the shareable link if a card has already been written).
   - Shows **Reset art** to revert to the default festival illustration at any time.
3. **Option B — Auto-Paint on Submit**:
   - If a style is entered and not yet painted for the active occasion, submitting the form automatically calls `POST /api/art` first and embeds the stored artwork URL in `POST /api/greet`.
4. **Fallback & Safety**:
   - Only verified server-stored artwork URLs are embedded in card links; if an image fails to load on the card page, it falls back gracefully to the default festival illustration and built-in SVG.

---

## 5. Attach a Personal Photo

1. User taps the camera button (`Add a photo`) and selects an image from camera or gallery.
2. Browser decodes with `createImageBitmap`, resizes to ≤1280 px, re-encodes as JPEG (stripping EXIF/GPS metadata), releases bitmap memory, and uploads via `POST /api/upload`.
3. Thumbnail row shows upload progress → `"Photo added. Anyone with the card link can see it."` with a **Remove** button (which revokes the preview object URL).
4. On submit, if an upload is still in flight, the form waits briefly and attaches the returned URL so the photo renders as a framed print with washi tape on the card.

---

## 6. Open a Received Card (Recipient — `/c.html#<card>`)

1. **Sealed Envelope**
   - Page decodes `#<card>` completely client-side (zero server calls).
   - Shows the themed full-bleed backdrop + kraft envelope addressed in the card's language (`For Amma` / `அம்மா`) with a 3D wax seal displaying the initial and a localized `"Tap to open"` hint.
2. **Unwrap Moment**
   - Tapping the envelope folds open the V-flap, slides away the envelope (`aria-hidden="true"`, `tabIndex=-1`), rises the tilted card (`aria-hidden="false"`), reveals message lines sequentially, and starts synthesized festival Web Audio music.
   - Reduced-motion users (`prefers-reduced-motion: reduce`) see the opened card immediately with music off and the toggle visible.
3. **Card Controls & Viral Loop**
   - Top bar: **Music on / Music off** pill toggle.
   - Bottom dock: **Share on WhatsApp**, **Read aloud** (shown only if a matching device voice exists; ducks music while speaking), **Replay** (re-seals and re-opens the envelope), and **"Make your own"** CTA linking back to `/`.
4. **Incomplete / Corrupt Link State**
   - Shows a friendly card: `"This card link is incomplete"` with a `"Make a card"` button back to `/`.

---

## 7. Text Wishwrap (Linq & Web Tester — `#text`)

1. **One-Tap SMS (Mobile)**: Tapping **"Text Wishwrap"** opens the Messages app prefilled with `START` to the Wishwrap number.
2. **Web Tester (No Phone Needed)**: Users can type into the embedded chat phone on `/` (`POST /api/brain`) to run the exact same conversation logic.
3. **Two-Message Reply & Revisions**:
   - Sending a request (`"Christmas card for Amma from Priya in Tamil"`) triggers typing indicator → Message 1: card text → Message 2: animated card link.
   - Follow-up messages (`"now in Hindi"`, `"make it funnier"`) revise the previous request automatically.
   - Group chats only trigger when the message addresses `"Wishwrap"`.
4. **Live Mirror**: Polls `GET /api/turns` (paused while tab is hidden) to display the last 5 redacted turns with phone numbers, emails, and links stripped.

---

## 8. Accessibility Across All Flows

- Keyboard navigation: skip-to-form link (`Skip to wish form`), semantic `<main>`, `<nav>`, and `<footer>` landmarks, `:focus-visible` outlines on every interactive control, and keyboard-accessible radio chips/dock.
- Screen readers: `aria-live="polite"` / `role="alert"` status updates, labeled inputs and fieldsets, `lang` attributes on native-script elements, and `aria-hidden` synchronization during envelope transitions.
- Contrast & Motion: WCAG 2.1 AA contrast ratios across light and dark panels; `prefers-reduced-motion` disables canvas loops and CSS animations; canvas loops also pause automatically when `document.hidden` is true.
