"use client";

import { useState } from "react";
import { refused, send } from "./send";

type Props = { staff: { id: string; role: "volunteer" | "organizer" }[]; always: string[] };
const roleName = { volunteer: "Volunteer", organizer: "Organizer" };

export function StaffPanel({ staff, always }: Props) {
  const [error, setError] = useState("");
  async function change(email: unknown, role: unknown) {
    const result = await send("staff", { email, role });
    if (refused(result)) setError(result.error);
    else location.reload();
  }
  return (
    <div className="stack">
      <h2>Who’s helping</h2>
      <p>Volunteers can check people in. Organizers can also see this page and choose who helps.</p>
      <ul className="rows">
        {always.map((email) => (
          <li className="line" key={email}>
            <span>
              <b>{email}</b>
              <br />
              Organizer
            </span>
          </li>
        ))}
        {staff.map(({ id, role }) => (
          <li className="line" key={id}>
            <span>
              <b>{id}</b>
              <br />
              {roleName[role]}
            </span>
            <button type="button" className="text" onClick={() => change(id, "none")} aria-label={`Remove ${id}`}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form
        className="stack"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void change(form.get("email"), form.get("role"));
        }}
      >
        <label className="field">
          Add someone by email
          <small>They get the role when they sign in with this email. Let them know yourself.</small>
          <input type="email" name="email" autoComplete="off" />
        </label>
        <div className="pair" role="group" aria-label="Role">
          <label>
            <input type="radio" name="role" value="volunteer" defaultChecked />
            Volunteer
          </label>
          <label>
            <input type="radio" name="role" value="organizer" />
            Organizer
          </label>
        </div>
        {error && (
          <p className="tell hot" role="alert">
            {error}
          </p>
        )}
        <button className="go line">Add them</button>
      </form>
    </div>
  );
}
