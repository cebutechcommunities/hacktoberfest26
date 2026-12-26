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
  for (const file of ["0001_october", "0002_sign_in"])
    sqlite.exec(readFileSync(new URL(`../migrations/${file}.sql`, import.meta.url), "utf8"));
  const prepare = (sql, values = []) => ({
    bind: (...next) => prepare(sql, next),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...values).map((row) => ({ ...row })) }),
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

const cookieOf = (response) => response.headers.get("set-cookie").split(";")[0];
/** Runs the work with Resend replaced, and returns the emails that would have gone out. */
async function catchingEmails(work, ok = true) {
  const real = globalThis.fetch;
  const emails = [];
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://api.resend.com/emails");
    emails.push(JSON.parse(options.body));
    return new Response("{}", { status: ok ? 200 : 500 });
  };
  try {
    await work(emails);
  } finally {
    globalThis.fetch = real;
  }
}
const real = { PRACTICE_KEY: undefined, RESEND_API_KEY: "test", MAIL_FROM: "Test <test@example.com>", ORGANIZERS: "Boss@example.com" };

test("a code sent by email signs someone in once", async () => {
  const { call } = site(real);
  await catchingEmails(async (emails) => {
    const asked = await call("/api/october/code", { body: { email: " Ana@Example.com " } });
    assert.deepEqual(await asked.json(), { ok: true });
    assert.deepEqual(emails[0].to, ["ana@example.com"]);
    const code = emails[0].text.match(/\d{6}/)[0];
    const enter = () => call("/api/october/sign-in", { body: { email: "ana@example.com", code } });
    const first = await enter();
    assert.equal((await first.json()).to, "/pass");
    assert.equal((await call("/register", { cookie: cookieOf(first) })).status, 200);
    assert.equal((await enter()).status, 400);
    // A second code has to wait a minute.
    assert.equal((await call("/api/october/code", { body: { email: "ana@example.com" } })).status, 429);
    assert.equal(emails.length, 1);
  });
});

test("a code stops working after five wrong tries, or ten minutes", async () => {
  const { call, DB } = site();
  const ask = async (email) => (await (await call("/api/october/code", { body: { email, key } })).json()).code;
  const enter = async (email, code) => (await call("/api/october/sign-in", { body: { email, code } })).status;
  const code = await ask("guess@example.com");
  const wrong = code === "000000" ? "000001" : "000000";
  for (let i = 0; i < 5; i++) assert.equal(await enter("guess@example.com", wrong), 400);
  assert.equal(await enter("guess@example.com", code), 400);
  const late = await ask("late@example.com");
  assert.equal(await enter("other@example.com", late), 400);
  DB.sqlite.exec("UPDATE codes SET expires = 1");
  assert.equal(await enter("late@example.com", late), 400);
});

test("codes are never shown without the practice key, and need a way to send them", async () => {
  const practice = await site().call("/api/october/code", { body: { email: "a@example.com", key: "wrong" } });
  assert.equal(practice.status, 403);
  const open = site({ ...real, RESEND_API_KEY: undefined });
  assert.equal((await open.call("/sign-in")).status, 404);
  // With no practice key set, sending none must not count as a match.
  assert.equal((await open.call("/api/october/code", { body: { email: "a@example.com" } })).status, 403);
  await catchingEmails(async () => {
    assert.equal((await site(real).call("/api/october/code", { body: { email: "a@example.com" } })).status, 502);
  }, false);
});

test("organizers choose who helps, and only organizers", async () => {
  const { call } = site({ ORGANIZERS: "Boss@example.com" });
  const enter = async (email) => {
    const { code } = await (await call("/api/october/code", { body: { email, key } })).json();
    const response = await call("/api/october/sign-in", { body: { email, code } });
    return { cookie: cookieOf(response), to: (await response.json()).to };
  };
  const boss = await enter("boss@example.com");
  const helper = await enter("helper@example.com");
  assert.equal(boss.to, "/organize");
  assert.equal(helper.to, "/pass");
  const set = (cookie, email, role) => call("/api/october/staff", { cookie, body: { email, role } });
  assert.equal((await set(helper.cookie, "helper@example.com", "organizer")).status, 401);
  assert.equal((await set(boss.cookie, "Helper@example.com", "volunteer")).status, 200);
  assert.equal((await call("/door", { cookie: helper.cookie })).status, 200);
  assert.equal((await set(helper.cookie, "friend@example.com", "volunteer")).status, 401);
  assert.match(await (await call("/organize", { cookie: boss.cookie })).text(), /helper@example\.com/);
  assert.equal((await set(boss.cookie, "boss@example.com", "none")).status, 400);
  assert.equal((await set(boss.cookie, "helper@example.com", "none")).status, 200);
  assert.notEqual((await call("/door", { cookie: helper.cookie })).status, 200);
});
