import type { Metadata } from "next";
import { Header, Footer } from "@/components/site-chrome";
import { editionOf, projectPath, yearPath, type Project } from "@/lib/editions";
import { siteOrigin, socialMetadata } from "@/lib/seo";

type Props = { year: number; project: Project };

const photoAlt = (project: Project) => `The ${project.name} team with organizers at the awarding`;

export function projectMetadata({ year, project }: Props): Metadata {
  const title = `${project.name}, ${year}`;
  const path = projectPath(year, project);
  return {
    title,
    description: project.about,
    alternates: { canonical: `${siteOrigin}${path}` },
    ...socialMetadata(
      `${title} | Hacktoberfest Cebu`,
      project.about,
      path,
      ...(project.photo ? [project.photo, photoAlt(project)] : []),
    ),
  };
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
  if (!project.team) return null;
  return (
    <div>
      <h2>{project.teamName ? `Team ${project.teamName}` : "Who made it"}</h2>
      <ul>
        {project.team.map(({ name, role, github }) => (
          <li key={name}>
            {name}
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
  const { photo, screenshot, story, note, video, submitted } = project;
  // Older projects only have a description, which nobody signed.
  const signed = Boolean(project.team || submitted);
  return (
    <>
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
            <img className="photo" src={photo} width={1200} height={512} fetchPriority="high" alt={photoAlt(project)} />
          )}
          <div className="project-body">
            <div>
              {story && signed && <h2>In the makers’ words</h2>}
              {story?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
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
              {screenshot && (
                // eslint-disable-next-line @next/next/no-img-element -- a local file, already sized
                <img className="screenshot" {...screenshot} loading="lazy" alt={`Screenshot of ${project.name}`} />
              )}
            </div>
            <aside>
              <Team project={project} />
              <Links project={project} />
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
