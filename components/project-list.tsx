import { projectLink, type Project } from "@/lib/editions";

function TeamAndDemo({ project }: { project: Project }) {
  if (!project.team && !project.video) return null;
  return (
    <p className="team">
      {project.team && `By ${project.team.join(", ")}. `}
      {project.video && (
        <a href={project.video} aria-label={`Watch the demo of ${project.name}`}>
          Watch the demo
        </a>
      )}
    </p>
  );
}

export function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <ul className="projects">
      {projects.map((project) => {
        const href = projectLink(project);
        return (
          <li key={project.slug} id={project.slug}>
            <h3>{href ? <a href={href}>{project.name}</a> : project.name}</h3>
            <p>{project.about}</p>
            {project.award && <p className="by">{project.award}</p>}
            <TeamAndDemo project={project} />
          </li>
        );
      })}
    </ul>
  );
}

export function PhotoProjects({ projects }: { projects: Project[] }) {
  return (
    <ul className="made">
      {projects.map((project) => (
        <li key={project.slug} id={project.slug}>
          <a href={projectLink(project)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local file, already sized */}
            <img
              src={project.photo}
              width={1200}
              height={512}
              loading="lazy"
              alt={`The ${project.name} team with organizers at the awarding`}
            />
            <h3>{project.name}</h3>
            <p>{project.about}</p>
            <p className="by">{project.award}</p>
          </a>
          <TeamAndDemo project={project} />
        </li>
      ))}
    </ul>
  );
}
