import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditionPage, editionMetadata } from "@/components/edition-page";
import { HomePage, homeMetadata } from "@/components/home-page";
import { isOver, years } from "@/lib/editions";

type Props = { params: Promise<{ year: string }> };

async function read({ params }: Props) {
  const { year } = await params;
  const found = years.find((each) => String(each) === year);
  if (!found) notFound();
  return found;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const year = await read(props);
  return isOver(year) ? editionMetadata(year) : homeMetadata;
}

export default async function Year(props: Props) {
  const year = await read(props);
  return isOver(year) ? <EditionPage year={year} /> : <HomePage />;
}
