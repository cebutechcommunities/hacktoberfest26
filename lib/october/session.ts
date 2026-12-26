import { cookies } from "next/headers";
import { db, getEnv } from "./env";
import { cleanEmail } from "./rules";

export type Role = "participant" | "volunteer" | "organizer";
export type Session = { id: string; email: string; until: number };
export const cookieName = "hfc_session";
const lasts = 60 * 60 * 24 * 14;

const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const decode = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));
const key = () =>
  crypto.subtle.importKey("raw", new TextEncoder().encode(getEnv().SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);

/** The Set-Cookie header that signs someone in. */
export async function signIn(id: string, email: string) {
  const session: Session = { id, email, until: Date.now() + lasts * 1000 };
  const body = encode(new TextEncoder().encode(JSON.stringify(session)));
  const seal = encode(new Uint8Array(await crypto.subtle.sign("HMAC", await key(), new TextEncoder().encode(body))));
  return `${cookieName}=${body}.${seal}; Path=/; Max-Age=${lasts}; HttpOnly; Secure; SameSite=Lax`;
}
export const signOut = `${cookieName}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export async function currentSession(): Promise<Session | null> {
  const [body, seal] = ((await cookies()).get(cookieName)?.value ?? "").split(".");
  if (!body || !seal) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", await key(), decode(seal), new TextEncoder().encode(body)))) return null;
    const session: Session = JSON.parse(new TextDecoder().decode(decode(body)));
    return session.until > Date.now() ? session : null;
  } catch {
    return null;
  }
}
export const alwaysOrganizers = () => (getEnv().ORGANIZERS ?? "").split(",").map(cleanEmail).filter(Boolean);
export async function roleOf(id: string): Promise<Role> {
  if (alwaysOrganizers().includes(id)) return "organizer";
  const found = await db().prepare("SELECT role FROM staff WHERE id = ?").bind(id).first<{ role: Role }>();
  return found?.role ?? "participant";
}
