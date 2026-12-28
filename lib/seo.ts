import type { Metadata } from "next";
import { gatherings } from "./content";
import { currentYear, editionOf, projectPath, yearPath, type Picture, type Project } from "./editions";
import { gatheringTimes } from "./gathering-state";

export const siteOrigin = "https://hf.cebutechcommunities.org";
export const homeTitle = "Hacktoberfest Cebu: the month Cebu builds its own tech";
export const homeDescription =
  "An October of meetups, mentoring and a project competition run by Cebu’s tech communities. See how it works, what people have built since 2020, and how to take part.";

export function metadataOrigin(host: string | null) {
  // Local assets stay local; preview and production hosts share one search identity.
  return host && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    ? `http://${host}`
    : siteOrigin;
}

export function socialMetadata(
  title: string,
  description: string,
  path: string,
  { src, width, height, alt }: Picture = { src: "/og.png", width: 1200, height: 630, alt: "Hacktoberfest Cebu" },
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      locale: "en_PH",
      siteName: "Hacktoberfest Cebu",
      title,
      description,
      url: `${siteOrigin}${path}`,
      images: [{ url: src, width, height, alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: src, alt }],
    },
  };
}

const organization = {
  "@type": "Organization",
  "@id": `${siteOrigin}/#organization`,
  name: "Cebu Tech Communities",
  url: "https://www.facebook.com/cebutechcommunities",
  logo: `${siteOrigin}/images/brand/icon.png`,
};

export const homeStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    organization,
    {
      "@type": "WebSite",
      "@id": `${siteOrigin}/#website`,
      name: "Hacktoberfest Cebu",
      alternateName: "Cebu Hacktoberfest",
      url: `${siteOrigin}/`,
      description: homeDescription,
      publisher: { "@id": `${siteOrigin}/#organization` },
    },
    {
      "@type": "EventSeries",
      "@id": `${siteOrigin}/#october`,
      name: `Hacktoberfest Cebu ${currentYear}`,
      url: `${siteOrigin}/#october`,
      description: homeDescription,
      subEvent: gatherings.map((event) => ({
        "@id": `${siteOrigin}/#oct-${event.day}`,
      })),
    },
    ...gatherings.map((event) => {
      const { startsAt, endsAt } = gatheringTimes(event);
      return {
        "@type": "Event",
        "@id": `${siteOrigin}/#oct-${event.day}`,
        name: event.title,
        description: event.summary,
        // The calendar's exclusive endDate is not an actual event end date; only a confirmed end time is.
        startDate: startsAt ?? event.date,
        ...(endsAt && { endDate: endsAt }),
        eventStatus: "https://schema.org/EventScheduled",
        ...(event.venue && {
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: {
            "@type": "Place",
            name: event.venue.name,
            address: {
              "@type": "PostalAddress",
              streetAddress: event.venue.address,
              addressLocality: "Cebu City",
              addressRegion: "Cebu",
              addressCountry: "PH",
            },
          },
        }),
        url: `${siteOrigin}/#oct-${event.day}`,
        superEvent: { "@id": `${siteOrigin}/#october` },
      };
    }),
  ],
};

function breadcrumbs(...pages: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["Hacktoberfest Cebu", "/"], ...pages].map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${siteOrigin}${path}`,
    })),
  };
}

/** What a year's own page says to search engines: its gatherings and its projects. */
export function editionStructuredData(year: number) {
  const { projects, gatherings: held = [] } = editionOf(year);
  const page = `${siteOrigin}/${year}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      breadcrumbs([String(year), `/${year}`]),
      ...held.map((event) => {
        const { startsAt, endsAt } = gatheringTimes({ date: event.date, time: event.time ?? null });
        const id = `${page}#oct-${event.date.slice(-2)}`;
        return {
          "@type": "Event",
          "@id": id,
          url: id,
          name: `Hacktoberfest Cebu ${year}: ${event.title}`,
          description: event.about,
          startDate: startsAt ?? event.date,
          ...(endsAt && { endDate: endsAt }),
          eventStatus: "https://schema.org/EventScheduled",
          ...(event.place && {
            location: event.place === "Online" ? { "@type": "VirtualLocation", url: page } : { "@type": "Place", name: event.place, address: `${event.venue?.address ?? event.place}, Cebu, Philippines` },
          }),
          ...(event.photos && { image: event.photos.map(({ src }) => `${siteOrigin}${src}`) }),
          organizer: event.hosts?.map((name) => ({ "@type": "Organization", name })) ?? { "@id": organization["@id"] },
        };
      }),
      {
        "@type": "ItemList",
        name: `Projects of Hacktoberfest Cebu ${year}`,
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: project.name,
          url: `${siteOrigin}${projectPath(year, project)}`,
        })),
      },
    ],
  };
}

/** What a project's page says to search engines: the project, its makers and its demo. */
export function projectStructuredData(year: number, project: Project) {
  const { name, about, repo, url, team, teamName, award, submitted, demo } = project;
  const page = `${siteOrigin}${projectPath(year, project)}`;
  const picture = project.photo ?? project.pictures?.[0].src ?? demo?.poster;
  const makers = team ? team.map((each) => ({ "@type": "Person", name: each.name })) : teamName && { "@type": "Organization", name: teamName };
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbs([String(year), yearPath(year)], [name, projectPath(year, project)]),
      {
        "@type": repo ? "SoftwareSourceCode" : "CreativeWork",
        "@id": `${page}#project`,
        name,
        description: about,
        url: page,
        ...(repo && { codeRepository: `https://github.com/${repo}` }),
        ...(url && { sameAs: url }),
        ...(picture && { image: `${siteOrigin}${picture}` }),
        ...(makers && { author: makers }),
        ...(award && { award: `${award}, Hacktoberfest Cebu ${year}` }),
        ...(submitted && { dateCreated: submitted }),
      },
      ...(demo
        ? [
            {
              "@type": "VideoObject",
              name: `Demo of ${name}, Hacktoberfest Cebu ${year}`,
              description: about,
              thumbnailUrl: `${siteOrigin}${demo.poster}`,
              contentUrl: `${siteOrigin}${demo.src}`,
              uploadDate: demo.published,
              about: { "@id": `${page}#project` },
            },
          ]
        : []),
    ],
  };
}

export function serializeStructuredData(value: unknown) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
