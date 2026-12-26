"use client";

import { useState } from "react";
import { refused, send } from "./send";

export function LeaveButton() {
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  async function leave() {
    const result = await send("leave", {});
    if (refused(result)) return setError(result.error);
    location.assign("/register");
  }
  if (!sure)
    return (
      <button type="button" className="text" onClick={() => setSure(true)}>
        Cancel my registration
      </button>
    );
  return (
    <div className="tell stack">
      <p>This deletes your answers and your pass right away. You can register again later.</p>
      {error && <p role="alert">{error}</p>}
      <div className="acts">
        <button type="button" className="go" onClick={leave}>
          Delete them
        </button>
        <button type="button" className="text" onClick={() => setSure(false)}>
          Keep my pass
        </button>
      </div>
    </div>
  );
}
