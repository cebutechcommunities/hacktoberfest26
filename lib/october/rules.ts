import { program } from "./program.ts";

export type Answers = {
  name: string;
  days: string[];
  adult: boolean;
  guardianEmail: string | null;
  photos: boolean;
};
export const isEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const cleanEmail = (value: unknown) => (typeof value === "string" ? value.trim().toLowerCase() : "");
export const cleanName = (value: unknown) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 80) : "";

/** Checks what someone sent. Gives back their answers, or which question to look at again. */
export function readAnswers(body: Record<string, unknown>, ownEmail: string): Answers | { field: string; error: string } {
  const name = cleanName(body.name);
  if (!name) return { field: "name", error: "Please add a name for your pass." };
  const asked = Array.isArray(body.days) ? body.days : [];
  const days = program.map((day) => day.id).filter((id) => asked.includes(id));
  if (!days.length) return { field: "days", error: "Pick at least one day. You can change it later." };
  if (typeof body.adult !== "boolean") return { field: "adult", error: "Please tell us if you’re 18 or older." };
  if (typeof body.photos !== "boolean") return { field: "photos", error: "Please tell us if photos are okay." };
  let guardianEmail: string | null = null;
  if (!body.adult) {
    guardianEmail = cleanEmail(body.guardianEmail);
    if (!isEmail(guardianEmail)) return { field: "guardianEmail", error: "Please add your parent or guardian’s email." };
    if (guardianEmail === ownEmail.toLowerCase())
      return { field: "guardianEmail", error: "That’s your own email. Please add your parent or guardian’s." };
  }
  return { name, days, adult: body.adult, guardianEmail, photos: body.photos };
}

/** "Mika Reyes" becomes "Mika R.", which is all a volunteer needs. */
export function shortName(name: string) {
  const parts = name.split(" ");
  return parts.length > 1 ? `${parts[0]} ${[...parts.at(-1)!][0]}.` : parts[0];
}

export async function hashCode(code: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code)));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
export function newCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "HFC" + [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => letters[byte % 32]).join("");
}
