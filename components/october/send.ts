export type Refusal = { error: string; field?: string };
/** Sends a change to the site. Never throws: no signal comes back as a refusal too. */
export async function send<T = { ok: true }>(action: string, body: unknown): Promise<T | Refusal> {
  try {
    const response = await fetch(`/api/october/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await response.json();
  } catch {
    return { error: "We couldn’t reach the website. Check your signal and try again." };
  }
}
export const refused = (result: object): result is Refusal => "error" in result;
