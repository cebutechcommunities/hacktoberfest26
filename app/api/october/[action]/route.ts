import { getEnv, isOpen } from "@/lib/october/env";
import { dayOf } from "@/lib/october/program";
import { cleanName, readAnswers } from "@/lib/october/rules";
import { currentSession, roleOf, signIn, signOut } from "@/lib/october/session";
import * as store from "@/lib/october/store";

type Context = { params: Promise<{ action: string }> };
const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const refuse = (status: number, error: string, field?: string) => reply({ error, field }, status);

async function staff(...allowed: string[]) {
  const session = await currentSession();
  return session && allowed.includes(await roleOf(session.id)) ? session : null;
}

export async function GET(request: Request, { params }: Context) {
  if (!isOpen() || (await params).action !== "door") return refuse(404, "Not found");
  if (!(await staff("volunteer", "organizer"))) return refuse(401, "Only volunteers can open the door list.");
  const query = new URL(request.url).searchParams;
  const day = dayOf(query.get("day"));
  if (!day) return refuse(404, "That day isn’t in the program.");
  const hash = query.get("hash");
  return reply(hash ? { guest: await store.findGuest(day.id, hash) } : await store.doorList(day.id));
}

export async function POST(request: Request, { params }: Context) {
  if (!isOpen()) return refuse(404, "Not found");
  // Only our own pages may send changes.
  const from = request.headers.get("origin");
  if (!from || new URL(from).host !== request.headers.get("host")) return refuse(403, "Please use the website itself.");
  let body: Record<string, unknown>;
  try {
    const sent = await request.json();
    if (!sent || typeof sent !== "object" || Array.isArray(sent)) throw new Error("Not an object");
    body = sent as Record<string, unknown>;
  } catch {
    return refuse(400, "We couldn’t read that.");
  }

  switch ((await params).action) {
    case "practice": {
      const { PRACTICE_KEY } = getEnv();
      if (!PRACTICE_KEY) return refuse(404, "Not found");
      if (body.key !== PRACTICE_KEY) return refuse(403, "That practice key isn’t right.");
      const id = `practice-${crypto.randomUUID()}`;
      if (body.role === "volunteer" || body.role === "organizer") await store.setRole(id, body.role);
      return reply({ ok: true }, 200, { "Set-Cookie": await signIn(id, `${id}@example.com`) });
    }
    case "sign-out":
      return reply({ ok: true }, 200, { "Set-Cookie": signOut });
    case "register": {
      const session = await currentSession();
      if (!session) return refuse(401, "Please sign in first.");
      const answers = readAnswers(body, session.email);
      if ("error" in answers) return refuse(400, answers.error, answers.field);
      await store.register(session, answers);
      return reply({ ok: true });
    }
    case "leave": {
      const session = await currentSession();
      if (!session) return refuse(401, "Please sign in first.");
      await store.removePerson(session.id);
      return reply({ ok: true });
    }
    case "door": {
      const session = await staff("volunteer", "organizer");
      if (!session) return refuse(401, "Only volunteers can check people in.");
      const day = dayOf(body.day);
      if (!day || !Array.isArray(body.changes) || body.changes.length > 100) return refuse(400, "We couldn’t read that.");
      const turnedDown: string[] = [];
      for (const change of body.changes as Record<string, unknown>[]) {
        if (!change || typeof change.id !== "string" || !change.id || change.id.length > 64) return refuse(400, "We couldn’t read that.");
        if (change.undo === true) {
          await store.undoCheckIn(day.id, change.id);
          continue;
        }
        const walkIn = cleanName(change.walkIn) || undefined;
        const hash = typeof change.hash === "string" ? change.hash : "";
        const at = typeof change.at === "string" && !Number.isNaN(Date.parse(change.at)) ? change.at : new Date().toISOString();
        if (!(await store.checkIn(day.id, { id: change.id, at, hash, walkIn }, session.id))) turnedDown.push(change.id);
      }
      return reply({ turnedDown, ...(await store.doorList(day.id)) });
    }
    case "guardian": {
      if (!(await staff("organizer"))) return refuse(401, "Only organizers can do this.");
      if (typeof body.id !== "string") return refuse(400, "We couldn’t read that.");
      await store.guardianSaidYes(body.id);
      return reply({ ok: true });
    }
    case "clear": {
      if (!getEnv().PRACTICE_KEY) return refuse(404, "Not found");
      if (!(await staff("organizer"))) return refuse(401, "Only organizers can do this.");
      await store.clearPractice();
      return reply({ ok: true });
    }
    default:
      return refuse(404, "Not found");
  }
}
