import type { Metadata } from "next";
import { Header, Footer } from "@/components/site-chrome";
import { StructuredData } from "@/components/structured-data";
import { editionOf, photoName, projectPath, yearPath, type Picture, type Project } from "@/lib/editions";
import { projectStructuredData, siteOrigin, socialMetadata } from "@/lib/seo";

type Props = { year: number; project: Project };

const photoAlt = (project: Project) => `The ${project.name} team with organizers at the awarding`;

/** The best picture for a link shared in a chat or a post. Portrait ones get cut, so they are left out. */
function sharePicture(project: Project): Picture | undefined {
  const { name, photo, demo, pictures = [] } = project;
  if (photo) return { src: photo, width: 1200, height: 512, alt: photoAlt(project) };
  if (demo && demo.width > demo.height) return { src: demo.poster, width: demo.width, height: demo.height, alt: `A moment from the demo of ${name}` };
  return pictures[0];
}

/** What the project is, then where it comes from, so a search result makes sense on its own. */
function describe({ year, project }: Props) {
  const { about, award, team, teamName } = project;
  const makers = teamName ? ` by team ${teamName}` : team && team.length < 4 ? ` by ${new Intl.ListFormat("en").format(team.map(({ name }) => name))}` : "";
  const origin = award ? `${award}, Hacktoberfest Cebu ${year}.` : `Open source${makers}, from Hacktoberfest Cebu ${year}.`;
  const whole = `${about}${/[.?!]$/.test(about) ? "" : "."} ${origin}`;
  return whole.length > 170 ? about : whole;
}

export function projectMetadata({ year, project }: Props): Metadata {
  const title = `${project.name} | Hacktoberfest Cebu ${year}`;
  const path = projectPath(year, project);
  const description = describe({ year, project });
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${siteOrigin}${path}` },
    ...socialMetadata(title, description, path, sharePicture(project)),
  };
}

function Figure({ picture, lead }: { picture: Picture; lead?: boolean }) {
  const { src, width, height, alt, caption } = picture;
  return (
    <figure className={lead ? "lead-picture" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local file, already sized */}
      <img src={src} width={width} height={height} alt={alt} {...(lead ? { fetchPriority: "high" } : { loading: "lazy" })} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function Links({ project }: { project: Project }) {
  const links = [
    ...(project.url ? [{ label: "Live version", url: project.url }] : []),
    ...(project.repo ? [{ label: "Code on GitHub", url: `https://github.com/${project.repo}` }] : []),
    ...(project.links ?? []),
  ];
  if (links.length === 0) return null;
  return (
    <div>
      <h2>Links</h2>
      <ul>
        {links.map(({ label, url }) => (
          <li key={url}>
            <a href={url}>{label}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Team({ project }: { project: Project }) {
  if (!project.team && !project.teamName) return null;
  if (!project.team)
    return (
      <div>
        <h2>Who made it</h2>
        <p>Team {project.teamName}</p>
      </div>
    );
  return (
    <div>
      <h2>{project.teamName ? `Team ${project.teamName}` : "Who made it"}</h2>
      <ul>
        {project.team.map(({ name, role, github }) => (
          <li key={name}>
            {name !== github && name}
            {role && <span>{role}</span>}
            {github && (
              <span>
                <a href={`https://github.com/${github}`} aria-label={`${name} on GitHub`}>
                  @{github}
                </a>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProjectPage({ year, project }: Props) {
  const { projects } = editionOf(year);
  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];
  const { photo, pictures = [], story, features, example, builtWith, since, note, video, demo, submitted } = project;
  // The team photo or our own copy of the demo leads. Without them, the first wide picture does.
  const lead = photo || demo || !pictures[0] || pictures[0].width < 1000 ? undefined : pictures[0];
  // Descriptions from before 2024 come from the code pages, not from the makers.
  const signed = year >= 2024 && Boolean(project.team || submitted);
  return (
    <>
      <StructuredData data={projectStructuredData(year, project)} />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header year={year} />
      <main id="main">
        <section className="project">
          <a href={`${yearPath(year)}#projects`}>All {year} projects</a>
          <h1>{project.name}</h1>
          <p className="lead">{project.about}</p>
          {project.award && (
            <p className="by">
              {project.award}, {year}
            </p>
          )}
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- a local file, already sized
            <img className="photo" style={photoName(year, project.slug)} src={photo} width={1200} height={512} fetchPriority="high" alt={photoAlt(project)} />
          )}
          {lead && <Figure picture={lead} lead />}
          {demo && (
            // eslint-disable-next-line jsx-a11y/media-has-caption -- the teams handed in no captions
            <video
              id="demo"
              src={demo.src}
              poster={demo.poster}
              width={demo.width}
              height={demo.height}
              aria-label={`Demo of ${project.name}`}
              controls
              playsInline
              preload="none"
            />
          )}
          <div className="project-body">
            <div>
              {story && signed && <h2>In the makers’ words</h2>}
              {story?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {features && (
                <>
                  <h2>What it does</h2>
                  <ul>
                    {features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </>
              )}
              {example && (
                <>
                  <h2>In use</h2>
                  <pre>{example}</pre>
                </>
              )}
              {since && (
                <>
                  <h2>Since then</h2>
                  <p>{since}</p>
                </>
              )}
              {note && (
                <>
                  <h2>A note from the maker</h2>
                  <p>{note}</p>
                </>
              )}
              {project.openToContributors && (
                <>
                  <h2>Open to help</h2>
                  <p>
                    This project welcomed help from anyone during Hacktoberfest {year}. To see what it needs now, look at{" "}
                    <a href={`https://github.com/${project.repo}/issues`}>its open tasks on GitHub</a>.
                  </p>
                </>
              )}
              {video && (
                <>
                  <h2>The demo</h2>
                  <iframe
                    src={video.replace("https://youtu.be/", "https://www.youtube-nocookie.com/embed/")}
                    title={`Demo of ${project.name}`}
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture; fullscreen"
                  />
                  <p>
                    <a href={video}>Watch it on YouTube</a>
                  </p>
                </>
              )}
              {pictures
                .filter((picture) => picture !== lead)
                .map((picture) => (
                  <Figure key={picture.src} picture={picture} />
                ))}
            </div>
            <aside>
              <Team project={project} />
              <Links project={project} />
              {builtWith && (
                <div>
                  <h2>Built with</h2>
                  <p>{builtWith.join(", ")}</p>
                </div>
              )}
              {submitted && (
                <p>
                  Submitted{" "}
                  <time dateTime={submitted}>
                    {new Date(submitted).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}
                  </time>
                </p>
              )}
            </aside>
          </div>
          <nav className="neighbors" aria-label="More projects">
            <a href={`${yearPath(year)}#projects`}>All {year} projects</a>
            <a href={projectPath(year, next)}>Next: {next.name}</a>
          </nav>
        </section>
      </main>
      <Footer />
    </>
  );
}
