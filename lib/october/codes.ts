import { db, getEnv } from "./env";

const minute = 60_000;
const lasts = 10 * minute;
const allowedTries = 5;
// A venue shares one internet address, so that limit is generous. The one per inbox is not.
const limits = { inbox: { every: minute, hourly: 5 }, address: { hourly: 200 } };

async function seal(purpose: string, value: string) {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(getEnv().SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, text.encode(`${purpose}\n${value}`)));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function sixDigits() {
  // Skip the few numbers that would make some codes likelier than others.
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= 4_294_000_000);
  return String(box[0] % 1_000_000).padStart(6, "0");
}

/** Makes a new code for this inbox, or says why not yet. The newest code is the only one that works. */
export async function makeCode(email: string, address: string, now = Date.now()): Promise<{ code: string } | { error: string }> {
  const inbox = await seal("inbox", email);
  const from = await seal("address", address);
  const recent = await db()
    .prepare(
      `SELECT COUNT(CASE WHEN who = ?1 THEN 1 END) AS inbox, MAX(CASE WHEN who = ?1 THEN at END) AS last,
       COUNT(CASE WHEN who = ?2 THEN 1 END) AS address FROM code_requests WHERE who IN (?1, ?2) AND at > ?3`,
    )
    .bind(inbox, from, now - 60 * minute)
    .first<{ inbox: number; last: number | null; address: number }>();
  if (recent?.last && now - recent.last < limits.inbox.every) return { error: "We just sent a code. Give it a minute, and check your spam folder." };
  if (recent && (recent.inbox >= limits.inbox.hourly || recent.address >= limits.address.hourly))
    return { error: "That’s a lot of codes. Please try again in an hour." };
  const code = sixDigits();
  await db().batch([
    db().prepare("DELETE FROM code_requests WHERE at < ?").bind(now - 24 * 60 * minute),
    db().prepare("DELETE FROM codes WHERE expires < ?").bind(now),
    db().prepare("INSERT INTO code_requests (who, at) VALUES (?, ?)").bind(inbox, now),
    db().prepare("INSERT INTO code_requests (who, at) VALUES (?, ?)").bind(from, now),
    db()
      .prepare(
        `INSERT INTO codes (email, code_hash, expires) VALUES (?, ?, ?)
         ON CONFLICT (email) DO UPDATE SET code_hash = excluded.code_hash, expires = excluded.expires, tries = 0`,
      )
      .bind(email, await seal("code", `${email}\n${code}`), now + lasts),
  ]);
  return { code };
}

/** True once, for the right code in time. Each try is counted before the code is compared. */
export async function useCode(email: string, code: string, now = Date.now()) {
  const counted = await db()
    .prepare("UPDATE codes SET tries = tries + 1 WHERE email = ? AND expires > ? AND tries < ?")
    .bind(email, now, allowedTries)
    .run();
  if (!counted.meta.changes) return false;
  const used = await db()
    .prepare("DELETE FROM codes WHERE email = ? AND code_hash = ?")
    .bind(email, await seal("code", `${email}\n${code}`))
    .run();
  return used.meta.changes > 0;
}

export const canSend = () => Boolean(getEnv().RESEND_API_KEY && getEnv().MAIL_FROM);
export async function sendCode(email: string, code: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${getEnv().RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: getEnv().MAIL_FROM,
      to: [email],
      subject: `${code} is your Hacktoberfest Cebu code`,
      text: `Your code is ${code}\n\nType it on the Hacktoberfest Cebu website to sign in. It works for 10 minutes.\n\nWe’ll never ask you for this code by message or phone. If you didn’t ask for it, you can ignore this email.`,
    }),
  });
  return response.ok;
}
