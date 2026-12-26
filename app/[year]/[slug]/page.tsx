import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectPage, projectMetadata } from "@/components/project-page";
import { editionOf, years } from "@/lib/editions";

type Props = { params: Promise<{ year: string; slug: string }> };

async function read({ params }: Props) {
  const { year: asked, slug } = await params;
  const year = years.find((each) => String(each) === asked);
  const project = year && editionOf(year).projects.find((each) => each.slug === slug);
  if (!year || !project) notFound();
  return { year, project };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return projectMetadata(await read(props));
}

export default async function Page(props: Props) {
  return <ProjectPage {...await read(props)} />;
}
