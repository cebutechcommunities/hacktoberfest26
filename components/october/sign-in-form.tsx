"use client";

import { useState } from "react";
import { refused, send } from "./send";

export function SignInForm({ practice }: { practice: boolean }) {
  const [sentTo, setSentTo] = useState("");
  const [shown, setShown] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setBusy(true);
    const key = practice ? sessionStorage.getItem("practice-key") : undefined;
    const result = await send<{ ok: true; code?: string }>("code", { email, key });
    setBusy(false);
    if (refused(result)) return setError(result.error);
    setError("");
    setShown(result.code ?? "");
    setSentTo(email);
  }
  async function enter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    setBusy(true);
    const result = await send<{ ok: true; to: string }>("sign-in", { email: sentTo, code });
    if (!refused(result)) return location.assign(result.to);
    setBusy(false);
    setError(result.error);
  }
  const trouble = error && (
    <p className="tell hot" role="alert">
      {error}
    </p>
  );

  if (!sentTo)
    return (
      <form key="email" className="stack" onSubmit={ask} noValidate>
        <label className="field">
          Email
          <input type="email" name="email" autoComplete="email" />
        </label>
        {trouble}
        <button className="go" disabled={busy}>
          Send me a code
        </button>
      </form>
    );
  return (
    <form key="code" className="stack" onSubmit={enter} noValidate>
      {shown ? (
        <p className="tell" role="status">
          Your code is <b>{shown}</b>. This is the practice version, so no email was sent.
        </p>
      ) : (
        <p role="status">We sent a code to {sentTo}. It works for 10 minutes. Not there? Look in your spam folder.</p>
      )}
      <label className="field">
        The 6 numbers
        <input type="text" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={9} />
      </label>
      {trouble}
      <button className="go" disabled={busy}>
        Sign in
      </button>
      <button
        type="button"
        className="text"
        onClick={() => {
          setSentTo("");
          setError("");
        }}
      >
        Get a new code, or change the email
      </button>
    </form>
  );
}
