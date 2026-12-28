import type { Metadata } from "next";
import { Header, Footer } from "@/components/site-chrome";
import { PhotoProjects, ProjectList } from "@/components/project-list";
import { StructuredData } from "@/components/structured-data";
import { SupporterCredits } from "@/components/supporter-credits";
import { YearCells } from "@/components/weave";
import { editionOf, type Contribution, type Gathering } from "@/lib/editions";
import { editionStructuredData, siteOrigin, socialMetadata } from "@/lib/seo";

export function editionMetadata(year: number): Metadata {
  const { projects, gatherings } = editionOf(year);
  const won = projects.some(({ award }) => award);
  const title = `Hacktoberfest Cebu ${year}: ${won ? "winners, projects" : "projects"}${gatherings ? " and events" : " and their code"}`;
  const description = gatherings
    ? `Hacktoberfest Cebu ${year}: its ${gatherings.length === 1 ? "gathering" : `${gatherings.length} gatherings`}, ${projects.length} open-source projects, ${won ? "winners, photos, organizers and sponsors" : "and who organized it"}.`
    : `The ${projects.length} open-source projects of Hacktoberfest Cebu ${year}, with links to their code.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${siteOrigin}/${year}` },
    ...socialMetadata(title, description, `/${year}`),
  };
}

function Timeline({ gatherings }: { gatherings: Gathering[] }) {
  return (
    <ol className="timeline">
      {gatherings.map((event) => (
        <li key={event.date} id={`oct-${event.date.slice(-2)}`}>
          <time dateTime={event.date}>
            October <b>{Number(event.date.slice(-2))}</b>
          </time>
          <div>
            <h3>{event.title}</h3>
            <p>{event.about}</p>
            {event.hosts && <p>Hosted by {new Intl.ListFormat("en").format(event.hosts)}.</p>}
            <p className="by">
              {event.attended && `${event.attended} people came. `}
              {event.place && `${event.place}. `}
              {[...(event.link ? [event.link] : []), ...(event.moreLinks ?? [])].map(({ label, url }, index) => (
                <span key={url}>
                  {index > 0 && " · "}
                  <a href={url} aria-label={`${label} of ${event.title}`}>
                    {label}
                  </a>
                </span>
              ))}
            </p>
            {event.photos && (
              <div className={event.photos[0].width < 800 ? "photos small" : "photos"}>
                {event.photos.map(({ src, width, height, alt }) => (
                  // eslint-disable-next-line @next/next/no-img-element -- a local file, already sized
                  <img key={src} src={src} width={width} height={height} loading="lazy" alt={alt} />
                ))}
              </div>
            )}
            {event.poster && (
              // eslint-disable-next-line @next/next/no-img-element -- a local file, already sized
              <img src={event.poster.src} width={event.poster.width} height={event.poster.height} loading="lazy" alt={event.poster.alt} />
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Contributions({ contributions }: { contributions: Contribution[] }) {
  const awarded = contributions.filter((each) => each.award);
  const others = contributions.filter((each) => !each.award);
  return (
    <div className="block" id="contributions">
      <h2>Help for projects that already existed</h2>
      <ul className="made">
        {awarded.map((each) => (
          <li key={each.url}>
            <a href={each.url}>
              {each.photo && (
                // eslint-disable-next-line @next/next/no-img-element -- a local file, already sized
                <img src={each.photo} width={1200} height={512} loading="lazy" alt={each.photoAlt ?? ""} />
              )}
              <h3>{each.by ?? each.title}</h3>
              <p>
                {each.by && `${each.title}, for `}
                {each.project}
              </p>
              {each.impact && <p>{each.impact}</p>}
              <p className="by">{each.award}</p>
            </a>
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <ul className="changes">
          {others.map((each) => (
            <li key={each.url}>
              <a href={each.url}>{each.title}</a>
              <span>{each.project}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EditionPage({ year }: { year: number }) {
  const { summary, flow, recap, gatherings, projects: all, contributions, judging, organizers, supporters } = editionOf(year);
  const won = all.filter((project) => project.award);
  const open = all.filter((project) => project.openToContributors);
  const rest = all.filter((project) => !project.award && !project.openToContributors);
  return (
    <>
      <StructuredData data={editionStructuredData(year)} />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header year={year} />
      <main id="main">
        <section className="edition">
          <div>
            <h1>October {year}</h1>
            <p>
              {summary ?? `${all.length} open-source projects from Hacktoberfest Cebu.`}
              {!summary && won.length === 0 && " We have no awards on record for this year."}
            </p>
          </div>
          <YearCells cells={all.map((project) => ({ ...project, year }))} />
        </section>
        {gatherings && (
          <section id="timeline" className="after-hero">
            <h2>{gatherings.length > 1 ? "How the month went" : "How it went"}</h2>
            {flow && <p>{flow}</p>}
            {recap && (
              <p>
                <a href={recap.url}>{recap.label}</a>
              </p>
            )}
            <Timeline gatherings={gatherings} />
          </section>
        )}
        <section id="projects" className="after-hero">
          {won.length > 0 && (
            <div className="block">
              <h2>The winners</h2>
              {won.every((project) => project.photo) ? <PhotoProjects year={year} projects={won} /> : <ProjectList year={year} projects={won} />}
            </div>
          )}
          {rest.length > 0 && (
            <div className="block">
              <h2>{won.length > 0 ? "Also built that month" : "The projects"}</h2>
              <ProjectList year={year} projects={rest} />
            </div>
          )}
          {open.length > 0 && (
            <div className="block">
              <h2>Projects that welcomed help</h2>
              <ProjectList year={year} projects={open} />
            </div>
          )}
          {contributions && <Contributions contributions={contributions} />}
        </section>
        {judging && (
          <section id="judging" className="mist">
            <h2>How the work was judged</h2>
            <div className="judging">
              {judging.map((group) => (
                <table key={group.title}>
                  <caption>{group.title}</caption>
                  <tbody>
                    {group.parts.map(([part, share]) => (
                      <tr key={part}>
                        <th scope="row">{part}</th>
                        <td>{share}%</td>
                      </tr>
                    ))}
                  </tbody>
                  {group.note && (
                    <tfoot>
                      <tr>
                        <td colSpan={2}>{group.note}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              ))}
            </div>
          </section>
        )}
        {(organizers || supporters) && <SupporterCredits year={year} organizers={organizers} supporters={supporters} />}
      </main>
      <Footer />
    </>
  );
}
