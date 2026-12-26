// The gatherings people register for. These are sample dates for the practice version.
// Replace them with the real program before registration opens.
export type Day = { id: string; date: string; title: string };
export const year = 2027;
export const program: Day[] = [
  { id: "opening", date: "2027-10-02", title: "Opening Ceremony" },
  { id: "ai-meetup", date: "2027-10-09", title: "AI Meetup" },
  { id: "deployment-day", date: "2027-10-17", title: "Deployment Day" },
  { id: "awarding", date: "2027-10-24", title: "Awarding Night" },
];
export const dayOf = (id: unknown) => program.find((day) => day.id === id);
/** Today's gathering, or the next one. In Cebu, which is always eight hours ahead of UTC. */
export function nextDay(now = new Date()) {
  const today = new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return program.find((day) => day.date >= today) ?? program[program.length - 1];
}
export const showDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
