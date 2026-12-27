import { photoName, projectPath, type Project } from "@/lib/editions";

function TeamAndDemo({ year, project }: { year: number; project: Project }) {
  const makers = project.team ? project.team.map(({ name }) => name).join(", ") : project.teamName && `team ${project.teamName}`;
  const demo = project.demo ? `${projectPath(year, project)}#demo` : project.video;
  if (!makers && !demo) return null;
  return (
    <p className="team">
      {makers && `By ${makers}${/[.?!]$/.test(makers) ? "" : "."} `}
      {demo && (
        <a href={demo} aria-label={`Watch the demo of ${project.name}`}>
          Watch the demo
        </a>
      )}
    </p>
  );
}

export function ProjectList({ year, projects }: { year: number; projects: Project[] }) {
  return (
    <ul className="projects">
      {projects.map((project) => (
        <li key={project.slug} id={project.slug}>
          <h3>
            <a href={projectPath(year, project)}>{project.name}</a>
          </h3>
          <p>{project.about}</p>
          {project.award && <p className="by">{project.award}</p>}
          <TeamAndDemo year={year} project={project} />
        </li>
      ))}
    </ul>
  );
}

export function PhotoProjects({ year, projects }: { year: number; projects: Project[] }) {
  return (
    <ul className="made">
      {projects.map((project) => (
        <li key={project.slug} id={project.slug}>
          <a href={projectPath(year, project)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local file, already sized */}
            <img
              src={project.photo}
              style={photoName(year, project.slug)}
              width={1200}
              height={512}
              loading="lazy"
              alt={`The ${project.name} team with organizers at the awarding`}
            />
            <h3>{project.name}</h3>
            <p>{project.about}</p>
            <p className="by">{project.award}</p>
          </a>
          <TeamAndDemo year={year} project={project} />
        </li>
      ))}
    </ul>
  );
}
