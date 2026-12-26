import { editionOf, pastYears } from "./editions";

// Public addresses of the original hf.cebutechcommunities.org site, and where each lives now.
export const oldLinks = [
  { source: "/projects", destination: "/2025#projects" },
  ...pastYears.map((year) => ({ source: `/projects/${year}`, destination: `/${year}#projects` })),
  ...pastYears.flatMap((year) =>
    editionOf(year).projects.map(({ slug }) => ({
      source: year === 2025 ? `/projects/submitted/${slug.replace("what-can-i-cook-2025", "what-can-i-cook")}` : `/projects/${slug}`,
      destination: `/${year}#${slug}`,
    })),
  ),
  { source: "/projects/cebby", destination: "/2025#cebby" },
  { source: "/contributions", destination: "/2025#contributions" },
  { source: "/contributions/best-open-source-contribution", destination: "/2025#contributions" },
  { source: "/contributions/best-open-source-contribution/2025", destination: "/2025#contributions" },
  { source: "/sponsor", destination: "/2025#supporters" },
  { source: "/events", destination: "/2025#timeline" },
  { source: "/criteria", destination: "/2025#judging" },
  // Signing in, submitting and volunteering ended with the old site.
  ...["join", "volunteer", "submit", "contact", "signin", "my-projects", "my-contributions", "my-volunteer"].map((page) => ({
    source: `/${page}`,
    destination: "/#participate",
  })),
];
