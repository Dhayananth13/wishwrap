"""Unit tests for the Wishwrap agent's helpers (no network)."""
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "agent"))
import agent as wishwrap  # noqa: E402

RESULT = {
    "card": {
        "title": "Coffee and carols", "emoji": "☕", "to": "Amma", "from": "Priya",
        "message": "இனிய கிறிஸ்துமஸ்!\nஅன்புடன்.",
        "occasion": "christmas", "language": "ta",
    },
    "url": "https://wishwrap.test/c.html#abc",
}


class AgentHelpers(unittest.TestCase):
    def test_greeting_detection(self):
        self.assertTrue(wishwrap.is_greeting_only("Hi!"))
        self.assertTrue(wishwrap.is_greeting_only("vanakkam"))
        self.assertFalse(wishwrap.is_greeting_only("hi make a card for amma"))

    def test_revision_joins_previous_request(self):
        prev = "Christmas card for Amma from Priya in Tamil"
        self.assertIn("Revision request: now in Hindi", wishwrap.build_prompt("now in Hindi", prev))
        self.assertEqual(wishwrap.build_prompt("A card for my team from Ravi", prev), "A card for my team from Ravi")
        self.assertEqual(wishwrap.build_prompt("make it funnier", ""), "make it funnier")

    def test_reply_has_card_and_whatsapp_links(self):
        text = wishwrap.format_reply(RESULT)
        self.assertIn("[Open the animated card](https://wishwrap.test/c.html#abc)", text)
        self.assertIn("https://wa.me/?text=", text)
        self.assertIn("இனிய கிறிஸ்துமஸ்", text)
        self.assertIn("— Priya", text)

    def test_request_card_raises_on_error(self):
        fake = mock.Mock(status_code=429)
        fake.json.return_value = {"error": "Too many cards"}
        with mock.patch.object(wishwrap.requests, "post", return_value=fake):
            with self.assertRaisesRegex(RuntimeError, "Too many cards"):
                wishwrap.request_card("x")

    def test_request_card_sends_source(self):
        fake = mock.Mock(status_code=200)
        fake.json.return_value = RESULT
        with mock.patch.object(wishwrap.requests, "post", return_value=fake) as post:
            self.assertEqual(wishwrap.request_card("hello card"), RESULT)
            self.assertEqual(post.call_args.kwargs["json"], {"prompt": "hello card", "source": "asi1"})

    def test_protocol_is_chat_protocol(self):
        self.assertEqual(wishwrap.protocol.name, "AgentChatProtocol")


if __name__ == "__main__":
    unittest.main()
