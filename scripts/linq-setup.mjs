// One-time: subscribe the Wishwrap webhook to Linq's message.received events.
// Usage (run on your own computer; the key stays in your terminal):
//   LINQ_API_KEY=... node scripts/linq-setup.mjs https://wishwrap.vercel.app/api/linq
// Then copy the printed signing secret into Vercel as LINQ_WEBHOOK_SECRET (Production) and redeploy.
const apiKey = process.env.LINQ_API_KEY;
const target = process.argv[2] || "https://wishwrap.vercel.app/api/linq";
if (!apiKey) {
  console.error("Set LINQ_API_KEY first: LINQ_API_KEY=... node scripts/linq-setup.mjs <webhook url>");
  process.exit(1);
}

const res = await fetch("https://api.linqapp.com/api/partner/v3/webhook-subscriptions", {
  method: "POST",
  headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
  body: JSON.stringify({ target_url: `${target}?version=2026-02-03`, subscribed_events: ["message.received"] }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`Linq returned ${res.status}:`, JSON.stringify(body));
  process.exit(1);
}
const secret = body.signing_secret || body.secret || body.webhook_secret || body?.data?.signing_secret;
console.log(`Subscribed ${target} to message.received (subscription ${body.id || "created"}).`);
console.log(secret
  ? `Signing secret (add to Vercel as LINQ_WEBHOOK_SECRET, then redeploy):\n${secret}`
  : `No signing secret field found in the response. Full response:\n${JSON.stringify(body, null, 2)}`);
