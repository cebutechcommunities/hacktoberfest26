"use client";

import { useState } from "react";
import type { Person } from "@/lib/october/store";
import { refused, send, type Refusal } from "./send";

type Props = { days: { id: string; title: string; when: string }[]; person: Person | null };

export function JoinForm({ days, person }: Props) {
  const [adult, setAdult] = useState(person?.adult);
  const [problem, setProblem] = useState<Refusal | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const yes = (name: string) => (form.has(name) ? form.get(name) === "yes" : undefined);
    setBusy(true);
    const result = await send("register", {
      name: form.get("name"),
      days: form.getAll("days"),
      adult: yes("adult"),
      guardianEmail: form.get("guardianEmail"),
      photos: yes("photos"),
    });
    if (!refused(result)) return location.assign("/pass");
    setBusy(false);
    setProblem(result);
    document.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
  }
  const trouble = (field: string) =>
    problem?.field === field && (
      <span className="tell hot" role="alert">
        {problem.error}
      </span>
    );

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <label className="field">
        What should we call you?
        <small>It’s on your pass. Volunteers see your first name and initial.</small>
        <input type="text" name="name" autoComplete="name" maxLength={80} defaultValue={person?.name} />
        {trouble("name")}
      </label>
      <fieldset>
        <legend>Which days are you coming?</legend>
        <div className="picks">
          {days.map((day) => (
            <label key={day.id}>
              <input type="checkbox" name="days" value={day.id} defaultChecked={!person || person.days.includes(day.id)} />
              {day.title}
              <small>{day.when}</small>
            </label>
          ))}
        </div>
        {trouble("days")}
      </fieldset>
      <fieldset>
        <legend>Are you 18 or older?</legend>
        <div className="pair">
          <label>
            <input type="radio" name="adult" value="yes" checked={adult === true} onChange={() => setAdult(true)} />
            Yes
          </label>
          <label>
            <input type="radio" name="adult" value="no" checked={adult === false} onChange={() => setAdult(false)} />
            Not yet
          </label>
        </div>
        {trouble("adult")}
      </fieldset>
      {adult === false && (
        <label className="field">
          Your parent or guardian’s email
          <small>An organizer asks them to say yes. Your place is kept while we wait.</small>
          <input type="email" name="guardianEmail" autoComplete="off" defaultValue={person?.guardianEmail ?? ""} />
          {trouble("guardianEmail")}
        </label>
      )}
      <fieldset>
        <legend>Can you be in event photos?</legend>
        <div className="pair">
          <label>
            <input type="radio" name="photos" value="yes" defaultChecked={person?.photos === true} />
            Yes
          </label>
          <label>
            <input type="radio" name="photos" value="no" defaultChecked={person?.photos === false} />
            Leave me out
          </label>
        </div>
        {trouble("photos")}
      </fieldset>
      {problem && !problem.field && (
        <p className="tell hot" role="alert">
          {problem.error}
        </p>
      )}
      <button className="go" disabled={busy}>
        {person ? "Save my answers" : "Register"}
      </button>
      <p className="small">
        We don’t ask for your phone number, address, birthday or ID. Your email and answers are deleted on December 31.
      </p>
    </form>
  );
}
