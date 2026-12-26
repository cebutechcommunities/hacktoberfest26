import type { Guest } from "@/lib/october/store";

/** One arrival, or taking one back, waiting to be sent. */
type Change = { id: string; at: string; hash?: string; walkIn?: string; name: string; undo?: true };
type Saved = { guests: Guest[]; here: number; queue: Change[] };
export type DoorState = Saved & {
  loaded: boolean;
  offline: boolean;
  signedOut: boolean;
  /** People the site turned down after a check-in without signal. */
  turnedDown: string[];
};
type Answer = { guests: Guest[]; here: number; turnedDown?: string[] };

const prefix = "hfc-door-";
export const emptyDoor: DoorState = {
  guests: [],
  here: 0,
  queue: [],
  loaded: false,
  offline: false,
  signedOut: false,
  turnedDown: [],
};

/**
 * The door list on a volunteer's phone. Everything happens on the phone first and is sent to the site
 * when there's signal, so the line keeps moving in a venue with bad internet.
 */
export class Door {
  state = emptyDoor;
  private listeners = new Set<() => void>();
  private sending = 0;
  private busy = false;

  private day: string;
  private storage: Storage;
  private request: typeof fetch;

  constructor(day: string, storage: Storage, request: typeof fetch = (...args) => fetch(...args)) {
    this.day = day;
    this.storage = storage;
    this.request = request;
    try {
      const saved: Saved | null = JSON.parse(storage.getItem(prefix + day) ?? "null");
      if (saved) this.state = { ...emptyDoor, ...saved, loaded: true };
      // A phone keeps one day's list. Another day stays only while it still has arrivals to send.
      for (const key of Object.keys(storage))
        if (key.startsWith(prefix) && key !== prefix + day && !JSON.parse(storage.getItem(key)!).queue.length) storage.removeItem(key);
    } catch {
      // Storage may be blocked. The door still works while the page stays open.
    }
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  snapshot = () => this.state;

  private set(change: Partial<DoorState>) {
    this.state = { ...this.state, ...change };
    try {
      if (this.state.signedOut) this.storage.removeItem(prefix + this.day);
      else {
        const { guests, here, queue } = this.state;
        this.storage.setItem(prefix + this.day, JSON.stringify({ guests, here, queue }));
      }
    } catch {
      // See the constructor.
    }
    this.listeners.forEach((listener) => listener());
  }

  isIn(guest: Guest) {
    const last = this.state.queue.findLast((change) => change.hash === guest.hash);
    return last ? !last.undo : guest.in;
  }
  count() {
    return this.state.queue.reduce((total, change) => total + (change.undo ? -1 : 1), this.state.here);
  }

  private add(change: Change) {
    this.set({ queue: [...this.state.queue, change] });
    void this.sync();
    return change;
  }
  arrive = (guest: Guest) =>
    this.add({ id: crypto.randomUUID(), at: new Date().toISOString(), hash: guest.hash, name: guest.name });
  walkIn = (name: string) => this.add({ id: crypto.randomUUID(), at: new Date().toISOString(), walkIn: name, name });
  undo = (change: Change) => {
    const at = this.state.queue.findIndex((each) => each.id === change.id);
    // Not sent yet, so nobody else needs to know.
    if (at >= this.sending) return this.set({ queue: this.state.queue.filter((each) => each.id !== change.id) });
    this.add({ ...change, undo: true });
  };

  /** Looks up a scanned pass: first on this phone, then on the site. */
  async find(hash: string): Promise<Guest | "unknown" | "offline"> {
    const known = this.state.guests.find((guest) => guest.hash === hash);
    if (known) return known;
    try {
      const response = await this.request(`/api/october/door?day=${this.day}&hash=${hash}`);
      if (!response.ok) return "offline";
      const { guest }: { guest: Guest | null } = await response.json();
      if (!guest) return "unknown";
      this.set({ guests: [...this.state.guests, guest] });
      return guest;
    } catch {
      return "offline";
    }
  }

  async sync() {
    if (this.busy || this.state.signedOut) return;
    this.busy = true;
    const changes = this.state.queue.slice(0, 100);
    this.sending = changes.length;
    let more = false;
    try {
      const response = changes.length
        ? await this.request("/api/october/door", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ day: this.day, changes }),
          })
        : await this.request(`/api/october/door?day=${this.day}`);
      if (response.status === 401) {
        this.set({ ...emptyDoor, signedOut: true });
      } else if (!response.ok) {
        this.set({ offline: true });
      } else {
        const { guests, here, turnedDown = [] }: Answer = await response.json();
        const names = changes.filter((change) => turnedDown.includes(change.id)).map((change) => change.name);
        this.set({
          guests,
          here,
          queue: this.state.queue.slice(changes.length),
          loaded: true,
          offline: false,
          turnedDown: [...this.state.turnedDown, ...names],
        });
        more = this.state.queue.length > 0;
      }
    } catch {
      this.set({ offline: true });
    }
    this.sending = 0;
    this.busy = false;
    if (more) await this.sync();
  }
  dismiss = () => this.set({ turnedDown: [] });
}
export type { Change };
