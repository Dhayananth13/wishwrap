// Privacy-safe outside-user count for Merry Shipmas judging.
// The sender's handle is hashed here (HMAC-SHA256, u_<24 hex>); the raw number never leaves this server.
import { createHmac } from "node:crypto";

export const MS_USERS_URL = "https://app.merryshipmas.com/api/v1/public/users";

export function hashPerson(handle, secret) {
  return `u_${createHmac("sha256", secret).update(String(handle).trim().toLowerCase()).digest("hex").slice(0, 24)}`;
}

export async function reportUser(handle, { fetchImpl = fetch, env = process.env } = {}) {
  const { MS_INGEST_KEY, MS_PROJECT_ID, MS_HASH_SECRET } = env;
  if (!handle || !MS_INGEST_KEY || !MS_PROJECT_ID || !MS_HASH_SECRET) return { sent: false, reason: "not_configured" };
  const hashed_person_id = hashPerson(handle, MS_HASH_SECRET);
  try {
    const res = await fetchImpl(MS_USERS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-MS-Ingest-Key": MS_INGEST_KEY },
      body: JSON.stringify({ project_id: MS_PROJECT_ID, channel: "linq", hashed_person_id }),
    });
    return { sent: res.ok, status: res.status, hashed_person_id };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}
