"use client";

import { useState, useSyncExternalStore } from "react";
import { refused, send } from "./send";

const roles = [
  { role: "email", label: "Yourself, by email", about: "Sign in with a code, the way it will really work.", to: "/sign-in" },
  { role: "participant", label: "A participant", about: "Register and get a pass.", to: "/register" },
  { role: "volunteer", label: "A volunteer", about: "Check people in at the door.", to: "/door" },
  { role: "organizer", label: "An organizer", about: "See how registration is going.", to: "/organize" },
];
const nothing = () => () => {};
// The key can come in the link after #, which browsers never send to the server.
const keyFromLink = () => decodeURIComponent(location.hash.slice(1)) || sessionStorage.getItem("practice-key") || "";

export function PracticeForm() {
  const given = useSyncExternalStore(nothing, keyFromLink, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState("");
  const key = typed ?? given;
  async function become(role: string, to: string) {
    if (role === "email") {
      sessionStorage.setItem("practice-key", key.trim());
      return location.assign(to);
    }
    const result = await send("practice", { key: key.trim(), role });
    if (refused(result)) return setError(result.error);
    sessionStorage.setItem("practice-key", key.trim());
    location.assign(to);
  }
  return (
    <div className="stack">
      <label className="field">
        Practice key
        <input type="text" id="practice-key" autoComplete="off" value={key} onChange={(event) => setTyped(event.target.value)} />
      </label>
      {error && (
        <p className="tell hot" role="alert">
          {error}
        </p>
      )}
      <ul className="rows">
        {roles.map(({ role, label, about, to }) => (
          <li className="line" key={role}>
            <span>
              <b>{label}</b>
              <br />
              {about}
            </span>
            <button type="button" className="go" onClick={() => become(role, to)} aria-label={`Continue as ${label.toLowerCase()}`}>
              Go
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
