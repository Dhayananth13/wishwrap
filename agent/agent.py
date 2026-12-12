"""Wishwrap agent: festive greeting cards over the Fetch.ai Chat Protocol.

Paste this file into an Agentverse Hosted Agent (Build tab). Agentverse runs it for you,
so there is no agent.run() here. Set GREET_API_URL to your Vercel deploy first.

Flow: ASI:One user asks for a card -> this agent calls the Wishwrap API (open model on
Nebius writes the greeting) -> agent replies with the greeting and a link to the animated
card, ready to share on WhatsApp. Follow-ups like "make it funnier" or "now in Hindi"
revise the last card.
"""

from datetime import datetime, timezone
from urllib.parse import quote
from uuid import uuid4

import requests
from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement,
    ChatMessage,
    EndSessionContent,
    StartSessionContent,
    TextContent,
    chat_protocol_spec,
)

GREET_API_URL = "https://YOUR-APP.vercel.app/api/greet"  # <- change to your deploy

LANGUAGE_NAMES = {
    "en": "English",
    "ta": "Tamil",
    "hi": "Hindi",
    "te": "Telugu",
    "kn": "Kannada",
    "ml": "Malayalam",
}

HELP_TEXT = (
    "Hi! I'm **Wishwrap** 🎄 I write animated festival cards with music, in English, Tamil, Hindi, "
    "Telugu, Kannada or Malayalam (one language per card), ready to share on WhatsApp.\n\n"
    "Ask in any of these languages, or a mix. Try: *\"A Christmas card for Amma from Priya, in Tamil. She loves filter coffee.\"*\n"
    "or *\"அப்பாவுக்கு ஒரு பொங்கல் வாழ்த்து\"* or *\"A funny New Year card for my team, from Priya.\"*"
)

REVISION_WORDS = (
    "make it", "change", "shorter", "longer", "funnier", "more ", "less ", "instead",
    "now in", "in hindi", "in tamil", "in telugu", "in kannada", "in malayalam",
    "in english", "again", "another", "redo", "try again", "different",
)

agent = Agent()
protocol = Protocol(spec=chat_protocol_spec)


def create_text_chat(text: str, end_session: bool = False) -> ChatMessage:
    content = [TextContent(type="text", text=text)]
    if end_session:
        content.append(EndSessionContent(type="end-session"))
    return ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=content)


def is_greeting_only(text: str) -> bool:
    words = text.lower().strip(" !.?").split()
    return len(words) <= 2 and all(w in {"hi", "hello", "hey", "help", "start", "vanakkam", "namaste"} for w in words)


def looks_like_revision(text: str) -> bool:
    lowered = text.lower()
    if len(lowered) >= 100 or "card for" in lowered:
        return False  # reads like a fresh request
    return any(w in lowered for w in REVISION_WORDS)


def build_prompt(text: str, previous: str) -> str:
    """Join a short follow-up to the last request so the card can be revised."""
    if previous and looks_like_revision(text):
        return f"{previous}\nRevision request: {text}"[-600:]
    return text[:600]


def format_reply(result: dict) -> str:
    card = result["card"]
    url = result["url"]
    lines = [f"{card.get('emoji', '✨')} **{card['title']}**", ""]
    if card.get("to"):
        lines.append(f"*For {card['to']}*")
    lines.append(card["message"].replace("\n", "  \n"))
    if card.get("from"):
        lines += ["", f"— {card['from']}"]
    share_text = quote(f"{card['title']} {card.get('emoji', '')} Open your card: {url}")
    lines += [
        "",
        f"🎴 **[Open the animated card]({url})**",
        f"📲 [Share on WhatsApp](https://wa.me/?text={share_text})",
        "",
        "_Want changes? Say \"make it funnier\", \"now in Hindi\" or \"shorter\"._",
    ]
    return "\n".join(lines)


def request_card(prompt: str) -> dict:
    response = requests.post(GREET_API_URL, json={"prompt": prompt, "source": "asi1"}, timeout=45)
    if response.status_code != 200:
        try:
            message = response.json().get("error", "")
        except ValueError:
            message = ""
        raise RuntimeError(message or f"API returned {response.status_code}")
    return response.json()


@protocol.on_message(ChatMessage)
async def handle_message(ctx: Context, sender: str, msg: ChatMessage):
    await ctx.send(
        sender,
        ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id),
    )

    text = " ".join(item.text for item in msg.content if isinstance(item, TextContent)).strip()
    if any(isinstance(item, StartSessionContent) for item in msg.content) and not text:
        return
    if not text or is_greeting_only(text):
        await ctx.send(sender, create_text_chat(HELP_TEXT))
        return

    storage_key = f"last:{sender}"
    previous = ctx.storage.get(storage_key) or ""
    prompt = build_prompt(text, previous)

    try:
        result = request_card(prompt)
        ctx.storage.set(storage_key, prompt)
        ctx.logger.info(f"Card made for {sender[:16]}: {result['card']['occasion']} / {result['card']['language']}")
        await ctx.send(sender, create_text_chat(format_reply(result)))
    except Exception as err:  # keep the chat alive whatever went wrong
        ctx.logger.error(f"Card failed: {err}")
        await ctx.send(
            sender,
            create_text_chat("Sorry, my card writer is busy right now 🎅 Please try again in a minute."),
        )


@protocol.on_message(ChatAcknowledgement)
async def handle_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
    pass


agent.include(protocol, publish_manifest=True)
