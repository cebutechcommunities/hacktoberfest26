// This year's gatherings, in the shape that the calendar and the public event data use.
import { currentYear, editionOf } from "./editions";

function nextDay(date: string) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

export const gatherings = (editionOf(currentYear).gatherings ?? []).map((event) => ({
  id: `cebu-${event.date}`,
  day: event.date.slice(-2),
  weekday: new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" }).format(new Date(event.date)),
  date: event.date,
  endDate: nextDay(event.date),
  title: event.title,
  summary: event.summary ?? event.about,
  time: event.time ?? null,
  venue: event.venue ?? null,
  registrationUrl: event.registrationUrl ?? null,
  eventUrl: event.eventUrl ?? null,
  edition: currentYear,
  name: `Hacktoberfest Cebu ${currentYear}`,
  timezone: "Asia/Manila",
}));
