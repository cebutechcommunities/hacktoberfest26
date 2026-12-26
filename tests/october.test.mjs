import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { Door } from "../components/october/door-store.ts";
import { hashCode, readAnswers, shortName } from "../lib/october/rules.ts";

const { default: worker } = await import("../dist/server/index.js");

/** Node's own SQLite behind the small part of Cloudflare D1 that the site uses. */
function database() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(new URL("../migrations/0001_october.sql", import.meta.url), "utf8"));
  const prepare = (sql, values = []) => ({
    bind: (...next) => prepare(sql, next),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
  });
  return { sqlite, prepare: (sql) => prepare(sql), batch: async (all) => Promise.all(all.map((each) => each.run())) };
}
const key = "practice-key-for-tests";
function site(extra = {}) {
  const DB = database();
  const env = {
    DB,
    SESSION_SECRET: "a secret only for tests",
    PRACTICE_KEY: key,
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    ...extra,
  };
  const call = (path, { cookie, body, origin = "http://localhost" } = {}) =>
    worker.fetch(
      new Request(`http://localhost${path}`, {
        method: body ? "POST" : "GET",
        headers: { host: "localhost", accept: "text/html", ...(origin && { origin }), ...(cookie && { cookie }), ...(body && { "content-type": "application/json" }) },
        body: body && JSON.stringify(body),
      }),
      env,
      { waitUntil() {}, passThroughOnException() {} },
    );
  const become = async (role) => {
    const response = await call("/api/october/practice", { body: { key, role } });
    assert.equal(response.status, 200);
    return response.headers.get("set-cookie").split(";")[0];
  };
  return { DB, call, become };
}
const answers = { name: "Mika Reyes", days: ["opening", "awarding"], adult: true, photos: false };
const post = async (each, action, cookie, body) => (await each.call(`/api/october/${action}`, { cookie, body })).json();
const hashOf = (each, name) => each.DB.sqlite.prepare("SELECT code_hash FROM people WHERE name = ?").get(name).code_hash;

test("without a database, none of the registration pages exist", async () => {
  const closed = site({ DB: undefined });
  for (const path of ["/register", "/pass", "/door", "/organize", "/practice", "/api/october/door?day=opening"])
    assert.equal((await closed.call(path)).status, 404, path);
  assert.equal((await closed.call("/api/october/practice", { body: { key, role: "organizer" } })).status, 404);
  assert.equal((await closed.call("/")).status, 200);
});

test("without a practice key, nobody can practice their way into a role", async () => {
  const real = site({ PRACTICE_KEY: undefined });
  assert.equal((await real.call("/practice")).status, 404);
  assert.equal((await real.call("/api/october/practice", { body: { key: undefined, role: "organizer" } })).status, 404);
  assert.equal((await site().call("/api/october/practice", { body: { key: "guess", role: "organizer" } })).status, 403);
});

test("someone registers, gets a pass, changes their answers and keeps the same pass", async () => {
  const each = site();
  const mika = await each.become("participant");
  assert.deepEqual(await post(each, "register", mika, answers), { ok: true });
  const pass = await (await each.call("/pass", { cookie: mika })).text();
  assert.match(pass, /Mika Reyes/);
  assert.match(pass, /aria-label="Your QR code"/);
  const before = hashOf(each, "Mika Reyes");
  await post(each, "register", mika, { ...answers, name: "Mika R", days: ["ai-meetup"] });
  assert.equal(hashOf(each, "Mika R"), before);
  assert.deepEqual(each.DB.sqlite.prepare("SELECT gathering FROM days").all().map((row) => row.gathering), ["ai-meetup"]);
  await post(each, "leave", mika, {});
  for (const table of ["people", "days"]) assert.equal(each.DB.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0);
});

test("answers are checked, with the question that needs another look", () => {
  const field = (change) => readAnswers({ ...answers, ...change }, "me@example.com").field;
  assert.equal(field({}), undefined);
  assert.equal(field({ name: "  " }), "name");
  assert.equal(field({ days: ["made-up"] }), "days");
  assert.equal(field({ adult: undefined }), "adult");
  assert.equal(field({ photos: undefined }), "photos");
  assert.equal(field({ adult: false }), "guardianEmail");
  assert.equal(field({ adult: false, guardianEmail: "ME@example.com" }), "guardianEmail");
  assert.equal(field({ adult: false, guardianEmail: "parent@example.com" }), undefined);
  assert.equal(shortName("Mika dela Cruz Reyes"), "Mika R.");
  assert.equal(shortName("Mika"), "Mika");
});

test("participants can’t open the door list or the organizers’ page", async () => {
  const each = site();
  const mika = await each.become("participant");
  const vol = await each.become("volunteer");
  for (const cookie of [undefined, mika, `${mika.slice(0, -2)}xx`]) {
    assert.equal((await each.call("/api/october/door?day=opening", { cookie })).status, 401);
    assert.equal((await each.call("/api/october/door", { cookie, body: { day: "opening", changes: [] } })).status, 401);
  }
  for (const [cookie, path] of [[mika, "/door"], [mika, "/organize"], [vol, "/organize"]])
    assert.ok([302, 303, 307, 308].includes((await each.call(path, { cookie })).status), path);
  for (const action of ["guardian", "clear"])
    assert.equal((await each.call(`/api/october/${action}`, { cookie: vol, body: { id: "x" } })).status, 401);
});

test("changes sent from another website are refused", async () => {
  const each = site();
  const mika = await each.become("participant");
  for (const origin of ["https://elsewhere.example", null])
    assert.equal((await each.call("/api/october/register", { cookie: mika, body: answers, origin })).status, 403);
});

test("volunteers see short names only, and nobody is counted twice", async () => {
  const each = site();
  await post(each, "register", await each.become("participant"), answers);
  const vol = await each.become("volunteer");
  const text = await (await each.call("/api/october/door?day=opening", { cookie: vol })).text();
  assert.doesNotMatch(text, /Reyes|example\.com|HFC/);
  const { guests } = JSON.parse(text);
  assert.deepEqual([guests[0].name, guests[0].photos, guests[0].hold, guests[0].in], ["Mika R.", false, false, false]);
  const arrive = (id) => ({ id, hash: guests[0].hash, at: new Date().toISOString() });
  const changes = [arrive("a"), arrive("b"), { id: "c", walkIn: "Lea" }, { id: "c", walkIn: "Lea" }];
  let door = await post(each, "door", vol, { day: "opening", changes });
  assert.equal(door.here, 2);
  assert.equal(door.guests[0].in, true);
  door = await post(each, "door", vol, { day: "opening", changes: [{ id: "a", undo: true }] });
  assert.equal(door.here, 1);
  // Someone registered for another day can still be found by their pass.
  const found = await (await each.call(`/api/october/door?day=ai-meetup&hash=${guests[0].hash}`, { cookie: vol })).json();
  assert.equal(found.guest.listed, false);
});

test("someone under 18 gets in only after their parent or guardian says yes", async () => {
  const each = site();
  const kid = await each.become("participant");
  const minor = { ...answers, name: "Sam Uy", adult: false, guardianEmail: "parent@example.com" };
  await post(each, "register", kid, minor);
  assert.match(await (await each.call("/pass", { cookie: kid })).text(), /still has to say yes/);
  const organizer = await each.become("organizer");
  const page = await (await each.call("/organize", { cookie: organizer })).text();
  assert.match(page, /parent@example\.com/);
  const change = { id: "a", hash: hashOf(each, "Sam Uy") };
  let door = await post(each, "door", organizer, { day: "opening", changes: [change] });
  assert.deepEqual([door.turnedDown, door.here, door.guests[0].hold], [["a"], 0, true]);
  const { id } = each.DB.sqlite.prepare("SELECT id FROM people").get();
  await post(each, "guardian", organizer, { id });
  // Saving the same answers keeps the yes. A different guardian has to be asked again.
  await post(each, "register", kid, minor);
  door = await post(each, "door", organizer, { day: "opening", changes: [change] });
  assert.deepEqual([door.turnedDown, door.here], [[], 1]);
  await post(each, "register", kid, { ...minor, guardianEmail: "other@example.com" });
  assert.equal(each.DB.sqlite.prepare("SELECT guardian_ok FROM people").get().guardian_ok, 0);
});

test("the door keeps working without signal and catches up later", async () => {
  const each = site();
  await post(each, "register", await each.become("participant"), answers);
  const cookie = await each.become("volunteer");
  const storage = {};
  Object.defineProperties(storage, {
    getItem: { value: (name) => storage[name] ?? null },
    setItem: { value: (name, value) => void (storage[name] = value) },
    removeItem: { value: (name) => void delete storage[name] },
  });
  let signal = true;
  const request = async (path, { body } = {}) => {
    if (!signal) throw new TypeError("No signal");
    return each.call(path, { cookie, body: body && JSON.parse(body) });
  };
  const settle = () => new Promise((done) => setTimeout(done, 50));

  const door = new Door("opening", storage, request);
  await door.sync();
  const [mika] = door.state.guests;
  assert.equal(await door.find(await hashCode("not a pass")), "unknown");
  signal = false;
  door.arrive(mika);
  const lea = door.walkIn("Lea");
  door.walkIn("Ben");
  await settle();
  door.undo(lea);
  assert.deepEqual([door.count(), door.isIn(mika), door.state.offline, door.state.queue.length], [2, true, true, 2]);

  // The phone's browser closes and opens again, still without signal.
  const again = new Door("opening", storage, request);
  assert.deepEqual([again.count(), again.isIn(mika)], [2, true]);
  signal = true;
  await again.sync();
  assert.deepEqual([again.count(), again.state.queue.length, again.state.offline], [2, 0, false]);
  assert.deepEqual(each.DB.sqlite.prepare("SELECT walk_in FROM checkins WHERE walk_in IS NOT NULL").all().map((row) => row.walk_in), ["Ben"]);

  // Taking back an arrival that was already sent.
  again.undo(again.arrive(mika));
  await settle();
  assert.equal(again.state.queue.length, 0);
});
