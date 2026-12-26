// What the running site was given. Without a database, none of the registration pages exist.
export type Statement = {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};
export type Database = {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<unknown>;
};
export type OctoberEnv = {
  DB?: Database;
  /** Signs the cookie that keeps people signed in. */
  SESSION_SECRET?: string;
  /** Sends the sign-in codes. Without it, only the practice version can sign people in. */
  RESEND_API_KEY?: string;
  /** Who the codes come from, such as "Hacktoberfest Cebu <hello@example.org>". */
  MAIL_FROM?: string;
  /** Emails that are always organizers, separated by commas. They can add the others on the site. */
  ORGANIZERS?: string;
  /** Set only on test copies: opens /practice, where anyone with the key can try every role. */
  PRACTICE_KEY?: string;
};

const holder = globalThis as { octoberEnv?: OctoberEnv };
export const setEnv = (env: OctoberEnv) => {
  holder.octoberEnv = env;
};
export const getEnv = (): OctoberEnv => holder.octoberEnv ?? {};
export const isOpen = () => Boolean(getEnv().DB && getEnv().SESSION_SECRET);
/** Where people go when they first have to say who they are. */
export const signInPath = () => (getEnv().PRACTICE_KEY ? "/practice" : "/sign-in");
export function db() {
  const { DB } = getEnv();
  if (!DB) throw new Error("No database");
  return DB;
}
