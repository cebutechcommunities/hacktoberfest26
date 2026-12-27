import { Header, Footer, facebook } from "@/components/site-chrome";
import { Month } from "@/components/month";
import { ProjectList } from "@/components/project-list";
import { Weave } from "@/components/weave";
import { gatherings } from "@/lib/content";
import { currentYear, editionOf, isOver, photoName, projectPath, questions, yearPath, years } from "@/lib/editions";
import { siteOrigin, homeStructuredData, serializeStructuredData } from "@/lib/seo";

export const homeMetadata = {
  alternates: { canonical: `${siteOrigin}/` },
};

const edition = editionOf(currentYear);
const winners = edition.projects.filter(({ award }) => award);
const past = [...years].reverse();
const steps = (edition.gatherings ?? []).map((event, index) => {
  const { day, weekday } = gatherings[index];
  return {
    id: `oct-${day}`,
    date: event.date,
    dateLabel: `${weekday}, October ${Number(day)}`,
    title: event.step ?? event.title,
    about: event.about,
    where: [event.title, event.place].filter(Boolean).join(", "),
  };
});
// One of the photographed teams is already in the opening photo.
const pictured = (slug: string) => slug !== "bayanihancebu";

export function HomePage() {
  const over = isOver(currentYear);
  const cells = past.flatMap((year) =>
    editionOf(year).projects.map(({ slug, name, about, award }) => ({ year, page: yearPath(year), slug, name, about, award })),
  );
  const asked = questions.map(({ ask, year, slug }) => {
    const project = editionOf(year).projects.find((each) => each.slug === slug)!;
    return { ask, year, project, href: projectPath(year, project) };
  });
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeStructuredData(homeStructuredData) }}
      />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <section className="hero">
          <div>
            <h1>The month Cebu builds its own tech</h1>
            <p>
              Hacktoberfest Cebu is an October of meetups, mentoring and a project competition, run by local tech
              communities. Come with an idea or just curiosity, and make something other people can use.
            </p>
            <a className="go" href="#october">
              See how it works
            </a>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local file, already sized */}
            <img
              src="/images/2025/hero.webp"
              width={1800}
              height={963}
              fetchPriority="high"
              alt="Four smiling teammates hold up their prizes and certificate beside an organizer"
            />
            <figcaption>The BayanihanCebu team at the 2025 awarding. They built a way to coordinate disaster relief.</figcaption>
          </figure>
        </section>

        <section className="dark why" id="story">
          <h2>We use tech all day. This is our month to make it.</h2>
          <p>
            What people make here is open source: the code is public, so anyone can use it, learn from it and improve it.
            Hacktoberfest celebrates that all over the world. In Cebu, it’s also where people meet, team up and find out
            they can build things.
          </p>
        </section>

        <section id="october">
          <h2>From an idea to something people can use</h2>
          <p>This {over ? "was" : "is"} the program for October {currentYear}: gatherings about a week apart, each with its own part to play.
            {over && (
              <>
                {" "}
                <a href={`/${currentYear}`}>See how {currentYear} went</a>.
              </>
            )}
          </p>
          {steps.length > 0 && <Month steps={steps} />}
        </section>

        {edition.projects.length > 0 && (
          <section id="projects" className="after-hero">
            <h2>Built in October {currentYear}</h2>
            <p>
              {winners.length > 0 ? (
                <>
                  The projects that won awards. <a href={`/${currentYear}#projects`}>See all {edition.projects.length} projects</a>.
                </>
              ) : (
                "Some of that month’s projects."
              )}{" "}
              Built one that isn’t here? <a href={facebook}>Tell us</a>.
            </p>
            <ProjectList year={currentYear} projects={winners.length > 0 ? winners : edition.projects} />
          </section>
        )}

        <section className="mist" id="questions">
          <h2>Everyday questions that became projects</h2>
          <ul className="asked">
            {asked.map(({ ask, year, project, href }) => (
              <li key={project.slug} className={project.photo && pictured(project.slug) ? "pictured" : undefined}>
                <a href={href}>
                  {project.photo && pictured(project.slug) && (
                    // eslint-disable-next-line @next/next/no-img-element -- a local file, already sized
                    <img
                      src={project.photo}
                      style={photoName(year, project.slug)}
                      width={1200}
                      height={512}
                      loading="lazy"
                      alt={`The ${project.name} team with organizers at the awarding`}
                    />
                  )}
                  <h3>{ask}</h3>
                  <p>
                    <b>{project.name}</b>, {year}. {project.about}
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="made">
          <h2>{cells.length} projects since {years.at(-1)}</h2>
          <p>Each diamond is one project that was built, or opened up for others to help with, at Hacktoberfest Cebu. Open a
            year to see how it went.</p>
          <Weave cells={cells} />
        </section>
      </main>
      <Footer />
    </>
  );
}
