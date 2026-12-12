# Testing

## 1. Testing Goals
Critical functionality:
- Input normalisation and output clamping (no bad data reaches a card)
- Model fallback when a Nebius model is retired or returns junk
- Card link round-trip (encode on server → decode in browser)
- Agent reply formatting and revision handling
- The two user journeys below, in a real browser

## 2. Test Types
Unit: lib/greet.js with a mocked fetch; agent helpers in Python.
Integration: dev-server in mock mode — POST /api/greet returns a card and URL.
End-to-end: Playwright screenshots of the maker and card page at 390 px and 1280 px.

## 3. Testing Tools
Unit: node:test (built in), Python unittest
Integration: node:test against dev-server
E2E: Playwright (Chromium)

## 4. Test File Structure
```
tests/
  art.test.js
  audit.test.js
  greet.test.js
  linq.test.js
  photo.test.js
  agent_test.py
```

## 5. Critical User Flows
Flow: Make and share a card (web)
1. Open /
2. Fill To "Amma", From "Priya", Christmas, Tamil, note
3. Press "Write my card"
4. Preview shows title, English, Tamil lines
5. "Share on WhatsApp" opens wa.me with the link
Expected result: card link opens c.html showing the same card.

Flow: Speak a message
1. Open / in Chrome on Android
2. Choose தமிழில், tap Speak, say "Amma-ku oru Christmas card, Priya kitta irundhu"
3. Text appears in the box; tap Write my card
Expected result: Christmas card to அம்மா from ப்ரியா, written entirely in Tamil. (Automated with a stubbed SpeechRecognition; check on a real phone after deploy.)

Flow: Add your own photo
1. Tap Add a photo, pick a large phone photo
2. "Photo added" appears; Write my card
Expected result: the card shows the photo framed under the illustration; the stored file is ≤1280 px with no EXIF. (Automated: tests/photo.test.js and a browser run with a 2400×1800 JPEG.)

Flow: Open a received card
1. Open /c.html#<card>
2. Envelope shows "For Amma"
3. Tap → card opens, lines appear
4. "Make your own" goes to /
Expected result: no network call needed to show the card; corrupt hash shows the incomplete-link state.

Flow: Chat (manual, on ASI:One after deploy)
1. "Christmas card for Amma from Priya in Tamil"
2. Reply has greeting, card link, WhatsApp link
3. "now in Hindi" → revised card

Flow: Text it (Linq)
1. Tap "Text Wishwrap" on a phone (opens Messages with START)
2. Send START → welcome (no links); send "Christmas card for Amma from Priya in Tamil"
3. Expect 2 replies within 15 s: Tamil card text, then the card link; "now in Hindi" revises
Expected result: /api/turns shows the turns redacted. Automated: tests/linq.test.js (signatures, payload versions, conversation, redaction, telemetry, full turn with mocked Linq and Nebius) and a browser run of the web tester.

## 6. Coverage
Target: all of lib/greet.js branches that touch user data or model output.

## 7. Commands
Lint: `npm run lint`
Test: `npm test` and `python3 -m unittest tests/agent_test.py`
Build: `npm run build` (runs lint + all JS tests)
Local run: `npm run dev` (mock mode without API keys)
Production start: `npm start`

## 8. Definition of Done
- [ ] Tests pass
- [ ] Both web flows verified with screenshots
- [ ] Chat flow verified on ASI:One after deploy
- [ ] No blocking errors in the browser console
