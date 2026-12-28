// Every year of Hacktoberfest Cebu, one file per year in content/. See content/README.md.
import y2020 from "@/content/2020.json";
import y2021 from "@/content/2021.json";
import y2023 from "@/content/2023.json";
import y2024 from "@/content/2024.json";
import y2025 from "@/content/2025.json";
import y2026 from "@/content/2026.json";
import asked from "@/content/questions.json";
import type { GatheringTime, Venue } from "./gathering-state";

export type Picture = { src: string; width: number; height: number; alt: string; caption?: string };
export type Project = {
  slug: string;
  name: string;
  about: string;
  repo?: string;
  url?: string;
  award?: string;
  photo?: string;
  /** The demo, on YouTube. */
  video?: string;
  /** The demo as a file of our own, for teams that handed one in. */
  demo?: { src: string; poster: string; width: number; height: number; published: string };
  teamName?: string;
  team?: { name: string; role?: string; github?: string }[];
  /** The project in its makers' own words, one entry per paragraph. */
  story?: string[];
  /** What it does, in the site’s words, one thing per entry. */
  features?: string[];
  /** A few lines that show it in use, from its own code page. */
  example?: string;
  builtWith?: string[];
  /** What became of it after that October. */
  since?: string;
  note?: string;
  links?: { label: string; url: string }[];
  /** Screenshots and graphics. The first one leads the page when there is no team photo. */
  pictures?: Picture[];
  /** The day it was handed in. */
  submitted?: string;
  openToContributors?: boolean;
};
export type Contribution = {
  title: string;
  project: string;
  url: string;
  award?: string;
  /** What the change did, in the organizers' words. */
  impact?: string;
  by?: string;
  photo?: string;
  photoAlt?: string;
};
export type Gathering = {
  date: string;
  title: string;
  about: string;
  /** What this gathering is for in the month, shown on the home page. */
  step?: string;
  place?: string;
  attended?: string;
  hosts?: string[];
  link?: { label: string; url: string };
  /** Photos, videos and anything else about it. */
  moreLinks?: { label: string; url: string }[];
  poster?: Picture;
  /** A few pictures of the day itself. */
  photos?: Picture[];
  // The rest feeds the calendar and the public event data. Leave out what isn't confirmed.
  summary?: string;
  time?: GatheringTime | null;
  venue?: Venue | null;
  registrationUrl?: string | null;
  eventUrl?: string | null;
};
export type Edition = {
  summary?: string;
  /** How one gathering led to the next. */
  flow?: string;
  /** A longer write-up somewhere else, such as on Medium. */
  recap?: { label: string; url: string };
  gatherings?: Gathering[];
  projects: Project[];
  contributions?: Contribution[];
  judging?: { title: string; parts: (string | number)[][]; note?: string }[];
  organizers?: { name: string; href: string; logo: string; width: number; height: number }[];
  supporters?: { label: string; members: { name: string; href?: string }[] }[];
};

const editions: Record<number, Edition> = {
  2020: y2020,
  2021: y2021,
  2023: y2023,
  2024: y2024,
  2025: y2025,
  2026: y2026,
};

/** Newest first. The home page is always about the first one, which gets its own page once its month is over. */
export const years = Object.keys(editions).map(Number).sort((a, b) => b - a);
export const currentYear = years[0];
export const pastYears = years.slice(1);
export const editionOf = (year: number) => editions[year];

export function isOver(year: number, now = new Date()) {
  const last = editions[year].gatherings?.at(-1);
  return year !== currentYear || Boolean(last && now >= new Date(`${last.date}T23:59:59+08:00`));
}
/** Where a year is told in full. */
export const yearPath = (year: number) => (isOver(year) ? `/${year}` : "/");

/** Everyday questions that teams here turned into projects. */
export const questions: { ask: string; year: number; slug: string }[] = asked;

/** Every project has a page of its own. */
/** Lets a team photo carry over from a list to the project’s own page. */
export const photoName = (year: number, slug: string) => ({ viewTransitionName: `photo-${year}-${slug}` });

export const projectPath = (year: number, project: { slug: string }) => `/${year}/${project.slug}`;
