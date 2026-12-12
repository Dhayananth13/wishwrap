// GET /api/turns — the last 5 turns with the Wishwrap number, phone numbers and emails removed.
import { median, recentTurns } from "../lib/mirror.js";

export async function GET() {
  const turns = await recentTurns(10);
  const latencies = turns.filter((t) => t.direction === "out").map((t) => t.latency_ms);
  return Response.json(
    { turns: turns.slice(0, 5), median_reply_latency_ms: median(latencies), redacted: true },
    { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}
