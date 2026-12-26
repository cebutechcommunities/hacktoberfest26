import { notFound, redirect } from "next/navigation";
import { Frame, privatePage } from "@/components/october/frame";
import { JoinForm } from "@/components/october/join-form";
import { getEnv, isOpen } from "@/lib/october/env";
import { program, showDate, year } from "@/lib/october/program";
import { currentSession } from "@/lib/october/session";
import { personOf } from "@/lib/october/store";

export const metadata = { title: "Register", ...privatePage };
export default async function Register() {
  if (!isOpen()) notFound();
  const session = await currentSession();
  if (!session) {
    // OneCebby takes this place once the site is registered with it.
    if (getEnv().PRACTICE_KEY) redirect("/practice");
    notFound();
  }
  const person = await personOf(session.id);
  return (
    <Frame>
      <h1>{person ? "Change your answers" : `Join Hacktoberfest Cebu ${year}`}</h1>
      {!person && <p>It’s free, and you don’t need a team or an idea yet. This takes about a minute.</p>}
      <JoinForm days={program.map(({ id, title, date }) => ({ id, title, when: showDate(date) }))} person={person} />
    </Frame>
  );
}
