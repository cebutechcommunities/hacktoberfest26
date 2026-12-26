"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Guest } from "@/lib/october/store";
import { cleanName, hashCode } from "@/lib/october/rules";
import { Door, emptyDoor, type Change } from "./door-store";
import { Scanner } from "./scanner";

type View = { at: "home" } | { at: "scan" } | { at: "walk" } | { at: "guest"; guest: Guest } | { at: "trouble"; text: string };
const never = () => () => {};
const notReady = () => emptyDoor;
const home: View = { at: "home" };

/** Keeps the page itself on the phone, so it opens again without signal. */
async function keepPage() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/door-sw.js", { scope: "/door" });
    const files = performance.getEntriesByType("resource").map((entry) => new URL(entry.name));
    const ours = files.filter((url) => url.origin === location.origin && /^\/(_next\/static|fonts|images)\//.test(url.pathname));
    const cache = await caches.open("door");
    await cache.addAll([...new Set([location.href, ...ours.map((url) => url.href)])]);
  } catch {
    // The door still works while the page stays open.
  }
}

export function DoorScreen({ day }: { day: string }) {
  const door = useMemo(() => (typeof window === "undefined" ? null : new Door(day, localStorage)), [day]);
  const state = useSyncExternalStore(door?.subscribe ?? never, door?.snapshot ?? notReady, notReady);
  const [view, setView] = useState<View>(home);
  const [last, setLast] = useState<Change | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!door) return;
    const sync = () => void door.sync();
    sync();
    void keepPage();
    const timer = setInterval(sync, 15000);
    addEventListener("online", sync);
    return () => {
      clearInterval(timer);
      removeEventListener("online", sync);
    };
  }, [door]);

  if (!door || !state.loaded)
    return (
      <p className="tell" role="status">
        {state.signedOut
          ? "You’re signed out, so the list was removed from this phone. Sign in again to go on."
          : state.offline
            ? "This phone has no signal and no saved list yet. Open this page once with signal before the doors open."
            : "Getting today’s list…"}
      </p>
    );

  const letIn = (change: Change) => {
    setLast(change);
    setSearch("");
    setView(home);
  };
  async function read(text: string) {
    const found = await door!.find(await hashCode(text));
    if (found === "unknown") setView({ at: "trouble", text: "That isn’t a pass for Hacktoberfest Cebu." });
    else if (found === "offline")
      setView({ at: "trouble", text: "They aren’t on today’s list, and there’s no signal to look further. You can add them as a walk-in." });
    else setView({ at: "guest", guest: found });
  }
  const back = (label = "Cancel") => (
    <button type="button" className="text" onClick={() => setView(home)}>
      {label}
    </button>
  );

  if (view.at === "scan")
    return (
      <div className="stack">
        <h2>Point at the pass</h2>
        <Scanner onRead={read} />
        {back()}
      </div>
    );
  if (view.at === "trouble")
    return (
      <div className="stack">
        <p className="tell hot" role="alert">
          {view.text}
        </p>
        <button type="button" className="go" onClick={() => setView({ at: "scan" })}>
          Scan again
        </button>
        <button type="button" className="go line" onClick={() => setView({ at: "walk" })}>
          Add a walk-in
        </button>
        {back()}
      </div>
    );
  if (view.at === "walk")
    return (
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          const name = cleanName(new FormData(event.currentTarget).get("walk-in"));
          if (name) letIn(door.walkIn(name));
        }}
      >
        <h2>Add a walk-in</h2>
        <label className="field">
          Name
          <small>A first name is enough.</small>
          <input type="text" name="walk-in" autoComplete="off" maxLength={80} required />
        </label>
        <p className="tell">If they’re under 18, send them to the help desk first.</p>
        <button className="go">Add and check in</button>
        {back()}
      </form>
    );
  if (view.at === "guest") {
    const guest = state.guests.find((each) => each.hash === view.guest.hash) ?? view.guest;
    const already = door.isIn(guest);
    return (
      <div className="stack">
        <h2>{guest.name}</h2>
        {already ? (
          <p className="tell hot">Already checked in. No need to do it twice.</p>
        ) : guest.hold ? (
          <p className="tell hot">Their parent or guardian hasn’t said yes yet. Please walk them to the help desk.</p>
        ) : (
          <p>{guest.listed ? "Registered for today." : "They have a pass, but didn’t register for today."}</p>
        )}
        {!guest.photos && <p className="tell">No photos, please. Give them a “no photos” sticker.</p>}
        {already || guest.hold ? (
          <button type="button" className="go" onClick={() => setView(home)}>
            Back to the door
          </button>
        ) : (
          <>
            <button type="button" className="go" onClick={() => letIn(door.arrive(guest))}>
              Check in
            </button>
            {back()}
          </>
        )}
      </div>
    );
  }

  const wanted = search.trim().toLowerCase();
  const names = state.guests.filter((guest) => guest.name.toLowerCase().includes(wanted));
  const registered = state.guests.filter((guest) => guest.listed).length;
  return (
    <div className="stack">
      <p className="count">
        <b>{door.count()}</b> came, {registered} registered
      </p>
      {last && (
        <p className="tell line" role="status">
          {last.name} is in.
          <button
            type="button"
            className="text"
            onClick={() => {
              door.undo(last);
              setLast(null);
            }}
          >
            Undo
          </button>
        </p>
      )}
      {state.turnedDown.length > 0 && (
        <div className="tell hot" role="alert">
          <p>
            Please look for {state.turnedDown.join(", ")}. They were let in without signal, but still need a parent or
            guardian’s yes, or their pass is no longer valid.
          </p>
          <button type="button" className="text" onClick={door.dismiss}>
            Done
          </button>
        </div>
      )}
      {(state.offline || state.queue.length > 0) && (
        <p className="tell" role="status">
          {state.offline ? "No signal. Keep going, this phone remembers." : "Sending…"}
          {state.queue.length > 0 && ` ${state.queue.length} to send.`}
        </p>
      )}
      <button type="button" className="go" onClick={() => setView({ at: "scan" })}>
        Scan a pass
      </button>
      <button type="button" className="go line" onClick={() => setView({ at: "walk" })}>
        No pass? Add a walk-in
      </button>
      <label className="field">
        Or find a name
        <input type="search" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <ul className="rows">
        {names.slice(0, wanted ? 50 : 8).map((guest) => (
          <li className="line" key={guest.hash}>
            {guest.name}
            {door.isIn(guest) ? (
              <span className="small">In</span>
            ) : (
              <button type="button" className="text" onClick={() => setView({ at: "guest", guest })} aria-label={`Open ${guest.name}`}>
                Open
              </button>
            )}
          </li>
        ))}
      </ul>
      {!names.length && <p>{wanted ? "No one by that name today." : "No one has registered for today yet."}</p>}
      {!wanted && names.length > 8 && <p className="small">Type a name to find the other {names.length - 8}.</p>}
    </div>
  );
}
