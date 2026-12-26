import { notFound, redirect } from "next/navigation";
import { DoorScreen } from "@/components/october/door-screen";
import { Frame, privatePage } from "@/components/october/frame";
import { getEnv, isOpen } from "@/lib/october/env";
import { dayOf, nextDay, program, showDate } from "@/lib/october/program";
import { currentSession, roleOf } from "@/lib/october/session";

export const metadata = { title: "Door", ...privatePage };
type Props = { searchParams: Promise<{ day?: string }> };

export default async function DoorPage({ searchParams }: Props) {
  if (!isOpen()) notFound();
  const session = await currentSession();
  if (!session || (await roleOf(session.id)) === "participant") {
    if (getEnv().PRACTICE_KEY) redirect("/practice");
    notFound();
  }
  const day = dayOf((await searchParams).day) ?? nextDay();
  return (
    <Frame>
      <div>
        <h1>{day.title}</h1>
        <p>Door, {showDate(day.date)}</p>
      </div>
      <DoorScreen key={day.id} day={day.id} />
      <nav className="others" aria-label="Other days">
        {program
          .filter((each) => each !== day)
          .map((each) => (
            <a key={each.id} href={`/door?day=${each.id}`}>
              {each.title}
            </a>
          ))}
      </nav>
    </Frame>
  );
}
