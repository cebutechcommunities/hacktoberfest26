import { db } from "./env";
import { program } from "./program";
import { hashCode, newCode, shortName, type Answers } from "./rules";
import type { Session } from "./session";

type Row = {
  id: string;
  name: string;
  adult: number;
  guardian_email: string | null;
  guardian_ok: number;
  photos: number;
  code: string;
};
export type Person = Answers & { code: string; waiting: boolean };

export async function personOf(id: string): Promise<Person | null> {
  const row = await db().prepare("SELECT * FROM people WHERE id = ?").bind(id).first<Row>();
  if (!row) return null;
  const { results } = await db().prepare("SELECT gathering FROM days WHERE person_id = ?").bind(id).all<{ gathering: string }>();
  const days = results.map((each) => each.gathering);
  return {
    name: row.name,
    adult: Boolean(row.adult),
    guardianEmail: row.guardian_email,
    photos: Boolean(row.photos),
    code: row.code,
    waiting: !row.adult && !row.guardian_ok,
    days: program.map((day) => day.id).filter((day) => days.includes(day)),
  };
}

export async function register(session: Session, answers: Answers) {
  const code = newCode();
  await db().batch([
    // The pass stays the same when answers change. A new guardian has to say yes again.
    db()
      .prepare(
        `INSERT INTO people (id, email, name, adult, guardian_email, photos, code, code_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           guardian_ok = CASE WHEN people.guardian_email IS excluded.guardian_email THEN people.guardian_ok ELSE 0 END,
           email = excluded.email, name = excluded.name, adult = excluded.adult,
           guardian_email = excluded.guardian_email, photos = excluded.photos`,
      )
      .bind(
        session.id,
        session.email,
        answers.name,
        Number(answers.adult),
        answers.guardianEmail,
        Number(answers.photos),
        code,
        await hashCode(code),
        new Date().toISOString(),
      ),
    db().prepare("DELETE FROM days WHERE person_id = ?").bind(session.id),
    ...answers.days.map((day) => db().prepare("INSERT INTO days (person_id, gathering) VALUES (?, ?)").bind(session.id, day)),
  ]);
}

const removal = (id: string) => [
  db().prepare("DELETE FROM checkins WHERE person_id = ?").bind(id),
  db().prepare("DELETE FROM days WHERE person_id = ?").bind(id),
  db().prepare("DELETE FROM people WHERE id = ?").bind(id),
];
export const removePerson = (id: string) => db().batch(removal(id));

export type Guest = {
  hash: string;
  name: string;
  photos: boolean;
  /** Under 18, and their parent or guardian hasn't said yes. */
  hold: boolean;
  /** Registered for this day. */
  listed: boolean;
  in: boolean;
};
type GuestRow = { code_hash: string; name: string; photos: number; adult: number; guardian_ok: number; listed: number; arrived: number };
const guest = (row: GuestRow): Guest => ({
  hash: row.code_hash,
  name: shortName(row.name),
  photos: Boolean(row.photos),
  hold: !row.adult && !row.guardian_ok,
  listed: Boolean(row.listed),
  in: Boolean(row.arrived),
});
const guests = `SELECT p.code_hash, p.name, p.photos, p.adult, p.guardian_ok,
  EXISTS (SELECT 1 FROM days d WHERE d.person_id = p.id AND d.gathering = ?1) AS listed,
  EXISTS (SELECT 1 FROM checkins c WHERE c.person_id = p.id AND c.gathering = ?1) AS arrived
  FROM people p`;

export async function doorList(gathering: string) {
  const list = await db()
    .prepare(`SELECT * FROM (${guests}) WHERE listed OR arrived ORDER BY name COLLATE NOCASE`)
    .bind(gathering)
    .all<GuestRow>();
  return { guests: list.results.map(guest), here: await cameTo(gathering) };
}
export async function findGuest(gathering: string, hash: string) {
  const row = await db().prepare(`${guests} WHERE p.code_hash = ?2`).bind(gathering, hash).first<GuestRow>();
  return row && guest(row);
}
async function cameTo(gathering: string) {
  const row = await db().prepare("SELECT COUNT(*) AS n FROM checkins WHERE gathering = ?").bind(gathering).first<{ n: number }>();
  return row?.n ?? 0;
}

export type Entry = { id: string; at: string; hash?: string; walkIn?: string };
/** Records an arrival. False means it was turned down: an unknown pass, or a parent or guardian still has to say yes. */
export async function checkIn(gathering: string, entry: Entry, by: string) {
  if (entry.walkIn) {
    await db()
      .prepare("INSERT OR IGNORE INTO checkins (id, gathering, walk_in, at, by_id) VALUES (?, ?, ?, ?, ?)")
      .bind(entry.id, gathering, entry.walkIn, entry.at, by)
      .run();
    return true;
  }
  const person = await db()
    .prepare("SELECT id FROM people WHERE code_hash = ? AND (adult = 1 OR guardian_ok = 1)")
    .bind(entry.hash)
    .first<{ id: string }>();
  if (!person) return false;
  await db()
    .prepare("INSERT OR IGNORE INTO checkins (id, gathering, person_id, at, by_id) VALUES (?, ?, ?, ?, ?)")
    .bind(entry.id, gathering, person.id, entry.at, by)
    .run();
  return true;
}
export const undoCheckIn = (gathering: string, id: string) =>
  db().prepare("DELETE FROM checkins WHERE id = ? AND gathering = ?").bind(id, gathering).run();

export async function overview() {
  const registered = await db()
    .prepare("SELECT gathering, COUNT(*) AS n FROM days GROUP BY gathering")
    .all<{ gathering: string; n: number }>();
  const came = await db()
    .prepare("SELECT gathering, COUNT(*) AS n, COUNT(walk_in) AS walk_ins FROM checkins GROUP BY gathering")
    .all<{ gathering: string; n: number; walk_ins: number }>();
  const people = await db().prepare("SELECT COUNT(*) AS n FROM people").first<{ n: number }>();
  const waiting = await db()
    .prepare("SELECT id, name, guardian_email AS guardianEmail FROM people WHERE adult = 0 AND guardian_ok = 0 ORDER BY created_at")
    .all<{ id: string; name: string; guardianEmail: string }>();
  return {
    people: people?.n ?? 0,
    waiting: waiting.results,
    days: program.map((day) => {
      const count = came.results.find((each) => each.gathering === day.id);
      return {
        ...day,
        registered: registered.results.find((each) => each.gathering === day.id)?.n ?? 0,
        came: count?.n ?? 0,
        walkIns: count?.walk_ins ?? 0,
      };
    }),
  };
}
export const guardianSaidYes = (id: string) =>
  db().prepare("UPDATE people SET guardian_ok = 1 WHERE id = ? AND adult = 0").bind(id).run();

export const staffList = async () =>
  (await db().prepare("SELECT id, role FROM staff WHERE id NOT LIKE 'practice-%' ORDER BY role, id").all<{ id: string; role: "volunteer" | "organizer" }>())
    .results;
export const removeRole = (id: string) => db().prepare("DELETE FROM staff WHERE id = ?").bind(id).run();
export const setRole = (id: string, role: "volunteer" | "organizer") =>
  db().prepare("INSERT INTO staff (id, role) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET role = excluded.role").bind(id, role).run();
export const clearPractice = () =>
  db().batch([
    ...["checkins", "days", "people", "codes"].map((table) => db().prepare(`DELETE FROM ${table}`)),
    db().prepare("DELETE FROM staff WHERE id NOT LIKE 'practice-%'"),
  ]);
