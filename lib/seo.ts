import type { Metadata } from "next";
import { gatherings } from "./content";
import { currentYear } from "./editions";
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
  image = "/og.png",
  alt = "Hacktoberfest Cebu",
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      locale: "en_PH",
      siteName: "Hacktoberfest Cebu",
      title,
      description,
      url: `${siteOrigin}${path}`,
      images: [{ url: image, alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image, alt }],
    },
  };
}

export const homeStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteOrigin}/#organization`,
      name: "Cebu Tech Communities",
      url: "https://www.facebook.com/cebutechcommunities",
    },
    {
      "@type": "WebSite",
      "@id": `${siteOrigin}/#website`,
      name: "Hacktoberfest Cebu",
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

export function serializeStructuredData(value: unknown) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
