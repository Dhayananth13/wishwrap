![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3)
![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1)

# Wishwrap

**Animated festival greeting cards in your family's language, ready for WhatsApp.**

Tell Wishwrap who the card is for, in English, Tamil, Hindi, Telugu, Kannada or Malayalam (mixing is fine). It writes a short, personal card in one language with an open model on Nebius Token Factory, and replies with the greeting, a link to the animated card (sealed envelope, festival illustration, music, read aloud) and a WhatsApp share link.

Occasions: Christmas, New Year 2027, Pongal / Sankranti, festive greetings.

## Try it
- "A Christmas card for Amma from Priya, in Tamil. She loves filter coffee."
- "அப்பாவுக்கு ஒரு பொங்கல் வாழ்த்து"
- "A funny New Year card for my team, from Priya, in Kannada."

Then revise it: "now in Hindi", "make it funnier", "shorter".

## How it works
1. Receives your message over the Agent Chat Protocol (from ASI:One or any agent).
2. Calls the Wishwrap API (https://wishwrap.vercel.app/api/greet), where an open model on Nebius writes the card.
3. Replies with the card text, the card link and a WhatsApp link. It remembers your last request so you can revise it.

## Links
- Web app: https://wishwrap.vercel.app
- Code: https://github.com/Dhayananth13/wishwrap

Built for Merry Shipmas 2026 (Fetch.ai "Get your agent hired" + Nebius "Run it on open models").
