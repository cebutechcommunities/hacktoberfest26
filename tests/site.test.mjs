import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

const expectedProgram = [
  {
    date: "2026-10-03",
    title: "Opening Ceremony",
    summary:
      "Opening salvo for the Philippines’ biggest open-source event. Mentoring for Open Source Project Competition joiners, plus talks on why open source matters and how to contribute or create projects.",
  },
  {
    date: "2026-10-10",
    title: "Meetup: Open Source AI Models & Harnesses",
    summary:
      "Workshops on using and modifying open-source / open-weight AI models and open-source AI harnesses. Also a checkpoint session for project competition participants.",
  },
  {
    date: "2026-10-18",
    title: "Meetup: Deployment Day",
    summary:
      "Workshops on deploying open-source projects and open-source / open-weight AI models to cloud platforms. Last checkpoint session for participants.",
  },
  {
    date: "2026-10-25",
    title: "Awarding Ceremony & VIP Dinner",
    summary:
      "Celebration with open-source advocates, community leaders, and builders for the close of the event — awarding and VIP dinner.",
  },
];

// Logistics as published on each gathering's Facebook event and MLH page.
const expectedLogistics = [
  {
    time: { start: "09:00", end: "17:00", checkIn: null },
    timeLabel: "9 AM – 5 PM",
    venue: { name: "lyf Cebu City", address: "E Capitol Rd" },
    registrationUrl: null,
    eventUrl: "https://www.facebook.com/events/1123083846891808/",
    startsAt: "2026-10-03T09:00:00+08:00",
    endsAt: "2026-10-03T17:00:00+08:00",
    utc: ["20261003T010000Z", "20261003T090000Z"],
  },
  {
    time: { start: "09:00", end: "17:00", checkIn: "08:00" },
    timeLabel: "9 AM – 5 PM",
    venue: { name: "DOST Region 7 Innovation Hub", address: "S&T Complex, Sudlon, Lahug" },
    registrationUrl:
      "https://events.mlh.com/events/14973-hacktoberfest-meetup-cebu-city-x-cebu-tech-communities",
    eventUrl: "https://www.facebook.com/events/1767145084336466/",
    startsAt: "2026-10-10T09:00:00+08:00",
    endsAt: "2026-10-10T17:00:00+08:00",
    utc: ["20261010T010000Z", "20261010T090000Z"],
  },
  { time: null, venue: null, registrationUrl: null, eventUrl: null, startsAt: null, endsAt: null, holdEnds: "2026-10-19T00:00:00+08:00" },
  { time: null, venue: null, registrationUrl: null, eventUrl: null, startsAt: null, endsAt: null, holdEnds: "2026-10-26T00:00:00+08:00" },
];
const hasEnded = (logistics) => Date.now() >= Date.parse(logistics.endsAt ?? logistics.holdEnds);
function expectedStatus(logistics) {
  if (hasEnded(logistics)) return { status: "completed", registrationStatus: "closed" };
  return {
    status: logistics.venue ? "scheduled" : "date_announced",
    registrationStatus: logistics.registrationUrl ? "open" : "not_announced",
  };
}

const { default: worker } = await import("../dist/server/index.js");
function request(path, method = "GET", host = "localhost") {
  return worker.fetch(
    new Request(`http://${host}${path}`, {
      method,
      headers: { accept: "text/html", host },
    }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

const pastYears = { 2025: 26, 2024: 10, 2023: 15, 2021: 8, 2020: 9 };

test("home says what Hacktoberfest Cebu is, how the month works and how to take part", async () => {
  for (const path of ["/"]) {
    const response = await request(path);
    assert.equal(response.status, 200);
    const html = (await response.text()).replaceAll("&amp;", "&").replaceAll("<!-- -->", "");
    assert.doesNotMatch(html, /href="[^"]*calendar\.ics|>Register|Save the dates|TBA|id="faq"/);
    assert.match(html, /<h1>The month Cebu builds its own tech<\/h1>/);
    for (const id of ["story", "october", "questions", "made", "projects", "participate"])
      assert.ok(html.includes(`id="${id}"`), id);
    for (const { date, title } of expectedProgram) {
      assert.ok(html.includes(`dateTime="${date}"`), date);
      assert.ok(html.includes(`<span>${title}, `), title);
      assert.ok(html.includes(`id="oct-${date.slice(-2)}"`), date);
    }
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    for (const year of [2026, ...Object.keys(pastYears)]) assert.ok(header.includes(`href="/${year}"`), year);
    // Every question leads to a project that is really listed.
    const asked = [...html.matchAll(/<a href="(\/\d{4}\/[\w-]+)"[^>]*>(?:<img[^>]*>)?<h3>/g)];
    assert.equal(asked.length, 7);
    for (const [, page] of asked) assert.equal((await request(page)).status, 200, page);
    assert.match(html, /property="og:image"/);
  }
});

test("2026 has a record of its own: gatherings in order, who hosted them, and projects", async () => {
  const html = (await (await request("/2026")).text()).replaceAll("&amp;", "&").replaceAll("<!-- -->", "");
  for (const { date, title } of expectedProgram) {
    assert.ok(html.includes(`dateTime="${date}"`), date);
    assert.ok(html.includes(`<h3>${title}</h3>`), title);
  }
  assert.match(html, /Hosted by AWS User Group Central Visayas and CeGNULUG\./);
  assert.equal(html.match(/<li id="[^"]+"><h3>/g)?.length, 22);
  // The organizers' list of winners, best overall first.
  assert.match(html, /<h2>The winners<\/h2>.*Agentica.*Best overall project.*Bantay Baha.*Best use of AI.*Pinky.*Most funny or best Easter egg.*Also built that month/s);
});

test("every picture exists, has a size and says what it shows", async () => {
  for (const year of [2020, 2021, 2023, 2024, 2025, 2026]) {
    const { projects, gatherings = [] } = JSON.parse(await readFile(new URL(`../content/${year}.json`, import.meta.url), "utf8"));
    const pictures = [...projects.flatMap((project) => project.pictures ?? []), ...gatherings.flatMap(({ poster, photos = [] }) => [...(poster ? [poster] : []), ...photos])];
    for (const { src, width, height, alt } of pictures) {
      await access(new URL(`../public${src}`, import.meta.url));
      assert.ok(width > 0 && height > 0 && alt, src);
    }
  }
});

test("browsers and phones find the site's icon", async () => {
  const html = await (await request("/")).text();
  for (const icon of ["/favicon.ico", "/images/brand/icon.png", "/apple-touch-icon.png"]) {
    assert.ok(html.includes(`href="${icon}"`), icon);
    await access(new URL(`../public${icon}`, import.meta.url));
  }
});

test("every demo of our own is on its project's page and small enough for the host", async () => {
  const { projects } = JSON.parse(await readFile(new URL("../content/2026.json", import.meta.url), "utf8"));
  const withDemo = projects.filter(({ demo }) => demo);
  assert.equal(withDemo.length, 20);
  const list = await (await request("/2026")).text();
  for (const { slug, demo } of withDemo) {
    assert.ok(demo.width > 0 && demo.height > 0, slug);
    await access(new URL(`../public${demo.poster}`, import.meta.url));
    assert.ok((await stat(new URL(`../public${demo.src}`, import.meta.url))).size < 25 * 1024 * 1024, slug);
    assert.ok((await (await request(`/2026/${slug}`)).text()).includes(`src="${demo.src}"`), slug);
    assert.ok(list.includes(`href="/2026/${slug}#demo"`), slug);
  }
});

test("every earlier year has a page with all its projects", async () => {
  for (const [year, count] of Object.entries(pastYears)) {
    const response = await request(`/${year}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal(html.match(/<li id="[^"]+"><(?:h3|a)\b/g)?.length, count, year);
  }
  const html = await (await request("/2025")).text();
  for (const name of ["Totoo Ba Ito?", "Barangay Konek", "Quiz Attack", "BayanihanCebu", "Yurii Yankin", "Neil Vallecer"])
    assert.ok(html.includes(name), name);
  // How the year went: gatherings with attendance, teams, demos, judging, organizers and sponsors.
  for (const each of ["Lisk Pitching Day", "170+ people came", "John Cez Casupanan", "https://youtu.be/CbO9pHo4uVQ", "How the work was judged", "Ethereum Philippines", "LegalMatch Philippines", "Added a new Criteria page"])
    assert.ok(html.includes(each), each);
  assert.equal(html.match(/<time dateTime="2025-10-/g)?.length, 5);
});

test("every project has a page with its details and people", async () => {
  let count = 0;
  for (const year of [2026, ...Object.keys(pastYears)]) {
    const list = await (await request(`/${year}`)).text();
    const pages = new Set([...list.matchAll(/href="(\/\d{4}\/[^"#]+)"/g)].map(([, path]) => path));
    for (const path of pages) {
      const response = await request(path);
      assert.equal(response.status, 200, path);
      assert.doesNotMatch(await response.text(), /[\w.+-]+@(?:gmail|yahoo|outlook|hotmail)\./, path);
    }
    count += pages.size;
  }
  assert.equal(count, 90);
  const html = (await (await request("/2025/totoo-ba-ito")).text()).replaceAll("<!-- -->", "");
  for (const each of ["official FDA Datasets", "Flutter mobile developer", "https://github.com/Cezzyy", "https://totoo-ba.pages.dev/", "youtube-nocookie.com/embed/CbO9pHo4uVQ", "October 22, 2025", "Best overall project, 2025"])
    assert.ok(html.includes(each), each);
  for (const path of ["/2024/totoo-ba-ito", "/2025/nothing", "/1999/varo-dev"])
    assert.equal((await request(path)).status, 404, path);
});

test("addresses of the original site lead to the same project here", async () => {
  for (const [from, to] of [
    ["/projects", "/2025#projects"],
    ["/projects/2020", "/2020#projects"],
    ["/projects/varo-dev", "/2024/varo-dev"],
    ["/projects/submitted/totoo-ba-ito", "/2025/totoo-ba-ito"],
    ["/projects/submitted/quiz-attack-ai-powered-quiz-battles", "/2025/quiz-attack-ai-powered-quiz-battles"],
    ["/projects/submitted/what-can-i-cook", "/2025/what-can-i-cook-2025"],
    ["/contributions/best-open-source-contribution/2025", "/2025#contributions"],
    ["/events", "/2025#timeline"],
    ["/criteria", "/2025#judging"],
    ["/sponsor", "/2025#supporters"],
    ["/join", "/#participate"],
  ]) {
    const response = await request(from);
    assert.equal(response.status, 307, from);
    const target = new URL(response.headers.get("location"), "http://localhost");
    assert.equal(target.pathname + target.hash, to);
    const page = await request(target.pathname);
    assert.equal(page.status, 200, to);
    if (target.hash) assert.ok((await page.text()).includes(`id="${target.hash.slice(1)}"`), to);
  }
});

test("event API lists confirmed logistics and keeps unannounced ones null", async () => {
  const response = await request("/api/v1/events");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  const { data } = await response.json();
  assert.deepEqual(
    data.map((event) => event.date),
    ["2026-10-03", "2026-10-10", "2026-10-18", "2026-10-25"],
  );
  assert.equal(new Set(data.map((event) => event.id)).size, 4);
  assert.deepEqual(
    data.map(({ date, title, summary }) => ({ date, title, summary })),
    expectedProgram,
  );
  for (const [index, event] of data.entries()) {
    const logistics = expectedLogistics[index];
    assert.deepEqual(event.time, logistics.time, event.date);
    assert.deepEqual(event.venue, logistics.venue, event.date);
    assert.equal(event.registrationUrl, logistics.registrationUrl, event.date);
    assert.equal(event.eventUrl, logistics.eventUrl, event.date);
    assert.equal(event.startsAt, logistics.startsAt, event.date);
    assert.equal(event.endsAt, logistics.endsAt, event.date);
    const { status, registrationStatus } = expectedStatus(logistics);
    assert.equal(event.status, status, event.date);
    assert.equal(event.registrationStatus, registrationStatus, event.date);
  }
  assert.equal((await request("/api/v1/events", "POST")).status, 405);
});

test("calendar holds unconfirmed dates and times confirmed gatherings in Manila", async () => {
  const response = await request("/calendar.ics");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Type"), /^text\/calendar/);
  assert.match(response.headers.get("Content-Disposition"), /^attachment/);
  const text = await response.text();
  assert.equal((text.match(/BEGIN:VEVENT/g) ?? []).length, 4);
  for (const line of text.split("\r\n"))
    assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = text.replace(/\r\n[ \t]/g, "");
  const blocks = unfolded.match(/BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT/g);
  for (const [index, event] of expectedProgram.entries()) {
    const block = blocks[index];
    const logistics = expectedLogistics[index];
    const readText = (property) =>
      block
        .split("\r\n")
        .find((line) => line.startsWith(`${property}:`))
        ?.slice(property.length + 1)
        .replace(/\\([\\,;nN])/g, (_, escaped) =>
          /[nN]/.test(escaped) ? "\n" : escaped,
        );
    assert.equal(readText("SUMMARY"), `Hacktoberfest Cebu 2026 — ${event.title}`);
    if (logistics.venue) {
      const [start, end] = logistics.utc;
      assert.ok(block.includes(`\r\nDTSTART:${start}\r\nDTEND:${end}\r\n`), event.date);
      assert.equal(readText("LOCATION"), `${logistics.venue.name}, ${logistics.venue.address}, Cebu City`);
      assert.match(block, /\r\nSTATUS:CONFIRMED\r\n/);
      assert.match(block, /\r\nTRANSP:OPAQUE\r\n/);
      // A higher sequence lets calendars that saved the earlier date hold accept the update.
      assert.match(block, /\r\nSEQUENCE:1\r\n/);
      const description = readText("DESCRIPTION");
      assert.ok(description.startsWith(`${event.summary}\n\n`), event.date);
      assert.equal(description.includes(`Register: ${logistics.registrationUrl}`), Boolean(logistics.registrationUrl), event.date);
      assert.ok(description.includes(`Event page: ${logistics.eventUrl}`), event.date);
    } else {
      const day = event.date.replaceAll("-", "");
      const nextDay = logistics.holdEnds.slice(0, 10).replaceAll("-", "");
      assert.ok(block.includes(`DTSTART;VALUE=DATE:${day}\r\nDTEND;VALUE=DATE:${nextDay}`), event.date);
      assert.equal(
        readText("DESCRIPTION"),
        `${event.summary}\n\nTentative date hold. Time, venue, and registration to be announced. Saving this date does not reserve a place.`,
      );
      assert.match(block, /\r\nSTATUS:TENTATIVE\r\n/);
      assert.match(block, /\r\nTRANSP:TRANSPARENT\r\n/);
      assert.doesNotMatch(block, /\r\nLOCATION:|\r\nDTSTART:/);
    }
  }
  const one = await (await request("/calendar.ics?date=2026-10-18")).text();
  assert.equal((one.match(/BEGIN:VEVENT/g) ?? []).length, 1);
  assert.match(one, /UID:cebu-2026-10-18@/);
  assert.equal(one, text.replace(/BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT\r\n/g, (block) =>
    block.includes("UID:cebu-2026-10-18@") ? block : "",
  ));
  assert.equal((await request("/calendar.ics?date=2026-10-99")).status, 404);
  assert.equal((await request("/calendar.ics?date=")).status, 404);
});

test("OpenAPI is available and unknown pages return 404", async () => {
  const response = await request("/openapi.json");
  assert.equal(response.status, 200);
  const spec = await response.json();
  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.paths["/api/v1/events"].get.operationId, "listEvents");
  const eventSchema = spec.paths["/api/v1/events"].get.responses["200"]
    .content["application/json"].schema.properties.data.items;
  for (const field of ["title", "summary"]) {
    assert.equal(eventSchema.properties[field]?.type, "string");
    assert.ok(eventSchema.required.includes(field));
  }
  // Every value the API can emit must be documented, or clients will reject live data.
  const { data } = await (await request("/api/v1/events")).json();
  for (const event of data) {
    assert.ok(eventSchema.properties.status.enum.includes(event.status), event.status);
    assert.ok(eventSchema.properties.registrationStatus.enum.includes(event.registrationStatus), event.registrationStatus);
    for (const field of ["time", "venue", "registrationUrl", "eventUrl", "startsAt", "endsAt"])
      assert.ok(eventSchema.properties[field], field);
  }
  assert.deepEqual(eventSchema.properties.status.enum, ["date_announced", "scheduled", "completed"]);
  assert.deepEqual(eventSchema.properties.registrationStatus.enum, ["not_announced", "open", "closed"]);
  assert.equal((await request("/not-a-real-page")).status, 404);
});

const canonicalOrigin = "https://hf.cebutechcommunities.org";
function metaValue(html, name) {
  return [...html.matchAll(/<meta\b[^>]*>/g)]
    .find(([tag]) => tag.includes(`name="${name}"`) || tag.includes(`property="${name}"`))?.[0]
    .match(/content="([^"]*)"/)?.[1];
}

test("search and social metadata describe the purpose and canonical aliases", async () => {
  for (const host of ["localhost:3000", "127.0.0.1:3000", "preview.pages.dev", "hf26.cebutechcommunities.org", "localhost.example.com"]) {
    for (const path of ["/", "/2026", "/2025"]) {
      const html = await (await request(path, "GET", host)).text();
      const canonical = path;
      const links = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)];
      assert.equal(links.length, 1);
      const canonicalHref = links[0][0].match(/href="([^"]+)"/)?.[1];
      assert.equal(new URL(canonicalHref).href, `${canonicalOrigin}${canonical}`);
      assert.equal(new URL(metaValue(html, "og:url")).href, `${canonicalOrigin}${canonical}`);
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
      const description = metaValue(html, "description");
      if (path === "/2026") {
        assert.equal(title, "Hacktoberfest Cebu 2026: winners, projects and events");
      } else if (path === "/2025") {
        assert.equal(title, "Hacktoberfest Cebu 2025: winners, projects and events");
        assert.match(description, /Hacktoberfest Cebu 2025: its 5 gatherings, 26 open-source projects/);
      } else {
        assert.equal(title, "Hacktoberfest Cebu: the month Cebu builds its own tech");
        assert.match(description, /how to take part/);
        assert.doesNotMatch(description, /TBA/);
      }
      assert.equal(metaValue(html, "og:title"), title);
      assert.equal(metaValue(html, "twitter:title"), title);
      assert.equal(metaValue(html, "og:description"), description);
      assert.equal(metaValue(html, "twitter:description"), description);
      const imageOrigin = /^(localhost|127\.0\.0\.1):/.test(host) ? `http://${host}` : canonicalOrigin;
      const image = "/og.png";
      assert.equal(metaValue(html, "og:image"), imageOrigin + image);
      assert.equal(metaValue(html, "twitter:image"), imageOrigin + image);
      assert.ok(metaValue(html, "og:image:alt"));
      assert.equal(metaValue(html, "twitter:image:alt"), metaValue(html, "og:image:alt"));
      assert.doesNotMatch(description, /Made in Cebu|Four October dates/);
    }
  }
});

test("every project page tells search engines what it is, who made it and where its demo is", async () => {
  const html = await (await request("/2026/agentica")).text();
  assert.match(html, /<title>Agentica \| Hacktoberfest Cebu 2026<\/title>/);
  assert.match(metaValue(html, "description"), /Best overall project, Hacktoberfest Cebu 2026\.$/);
  assert.equal(new URL(metaValue(html, "og:image")).pathname, "/videos/2026/agentica.webp");
  const graph = (path, page) => JSON.parse(page.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? assert.fail(path))["@graph"];
  const video = graph("agentica", html).find((node) => node["@type"] === "VideoObject");
  assert.equal(video.contentUrl, `${canonicalOrigin}/videos/2026/agentica.mp4`);
  assert.ok(!Number.isNaN(Date.parse(video.uploadDate)));
  for (const year of [2026, ...Object.keys(pastYears)]) {
    const nodes = graph(year, await (await request(`/${year}`)).text());
    assert.equal(nodes.find((node) => node["@type"] === "ItemList").numberOfItems, year === 2026 ? 22 : pastYears[year], String(year));
    for (const event of nodes.filter((node) => node["@type"] === "Event")) assert.ok(event.startDate.startsWith(`${year}-`) && event.name && event.organizer, event.name);
  }
});

test("sitemap lists canonical public pages and robots permits crawling", async () => {
  const sitemap = await request("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("Content-Type"), /application\/xml/);
  const xml = await sitemap.text();
  assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(listed.slice(0, 7), ["/", "/2026", "/2025", "/2024", "/2023", "/2021", "/2020"].map((path) => canonicalOrigin + path));
  assert.equal(new Set(listed).size, 7 + 90 + 1);
  assert.ok(listed.includes(`${canonicalOrigin}/2025/totoo-ba-ito`));
  assert.doesNotMatch(xml, /\/api\/|calendar\.ics|lastmod/);
  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("Content-Type"), /text\/plain/);
  assert.equal(await robots.text(), `User-agent: *\nAllow: /\n\nSitemap: ${canonicalOrigin}/sitemap.xml\n`);
});

test("homepage JSON-LD locates confirmed gatherings without inventing the rest", async () => {
  for (const path of ["/"]) {
    const html = await (await request(path)).text();
    const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length, 1);
    const data = JSON.parse(scripts[0][1]);
    assert.equal(data["@context"], "https://schema.org");
    const graph = data["@graph"];
    assert.equal(graph.find((node) => node["@type"] === "WebSite").url, canonicalOrigin + "/");
    assert.equal(graph.find((node) => node["@type"] === "Organization").name, "Cebu Tech Communities");
    const series = graph.find((node) => node["@type"] === "EventSeries");
    const events = graph.filter((node) => node["@type"] === "Event");
    assert.equal(events.length, 4);
    assert.deepEqual(events.map((event) => ({ date: event.startDate.slice(0, 10), title: event.name, summary: event.description })), expectedProgram);
    assert.deepEqual(series.subEvent, events.map((event) => ({ "@id": event["@id"] })));
    for (const [index, event] of events.entries()) {
      const logistics = expectedLogistics[index];
      assert.equal(event.eventStatus, "https://schema.org/EventScheduled");
      assert.equal(event.superEvent["@id"], series["@id"]);
      assert.equal(event.url, `${canonicalOrigin}/#oct-${expectedProgram[index].date.slice(-2)}`);
      if (logistics.venue) {
        assert.equal(event.startDate, logistics.startsAt);
        assert.equal(event.endDate, logistics.endsAt);
        assert.equal(event.eventAttendanceMode, "https://schema.org/OfflineEventAttendanceMode");
        assert.deepEqual(event.location, {
          "@type": "Place",
          name: logistics.venue.name,
          address: {
            "@type": "PostalAddress",
            streetAddress: logistics.venue.address,
            addressLocality: "Cebu City",
            addressRegion: "Cebu",
            addressCountry: "PH",
          },
        });
      } else {
        assert.equal(event.startDate, expectedProgram[index].date);
        for (const field of ["location", "endDate", "eventAttendanceMode"])
          assert.equal(event[field], undefined, field);
      }
      for (const field of ["offers", "startTime", "isAccessibleForFree", "maximumAttendeeCapacity", "performer", "sponsor"])
        assert.equal(event[field], undefined, field);
    }
    assert.doesNotMatch(scripts[0][1], /RegistrationOpen|InStock/);
  }
});

test("join mock starts with email and keeps participation history out of the initial page", async () => {
  const response = await request('/join-mock');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /INTERACTIVE MOCK/);
  assert.match(html, /type="email"/);
  assert.match(html, /noindex/);
  assert.doesNotMatch(html, /Your previous chapters/);
});
