"use client";

import { useState } from "react";
import { refused, send } from "./send";

function useAction(action: string, body: unknown) {
  const [error, setError] = useState("");
  const run = async () => {
    const result = await send(action, body);
    if (refused(result)) setError(result.error);
    else location.reload();
  };
  return { run, error: error && <span role="alert">{error}</span> };
}
export function GuardianButton({ id, name }: { id: string; name: string }) {
  const { run, error } = useAction("guardian", { id });
  return (
    <span>
      <button type="button" className="go line" onClick={run} aria-label={`${name}’s parent or guardian said yes`}>
        They said yes
      </button>
      {error}
    </span>
  );
}
export function ClearPractice() {
  const { run, error } = useAction("clear", {});
  const [sure, setSure] = useState(false);
  return (
    <p>
      <button type="button" className="text" onClick={sure ? run : () => setSure(true)}>
        {sure ? "Really delete everyone in this practice version" : "Clear the practice data"}
      </button>
      {error}
    </p>
  );
}
