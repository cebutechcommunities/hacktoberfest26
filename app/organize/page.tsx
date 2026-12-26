import { notFound, redirect } from "next/navigation";
import { Frame, privatePage } from "@/components/october/frame";
import { ClearPractice, GuardianButton } from "@/components/october/organizer-buttons";
import { StaffPanel } from "@/components/october/staff-panel";
import { getEnv, isOpen, signInPath } from "@/lib/october/env";
import { showDate } from "@/lib/october/program";
import { alwaysOrganizers, currentSession, roleOf } from "@/lib/october/session";
import { overview, staffList } from "@/lib/october/store";

export const metadata = { title: "Organizers", ...privatePage };

export default async function Organize() {
  if (!isOpen()) notFound();
  const session = await currentSession();
  if (!session || (await roleOf(session.id)) !== "organizer") {
    redirect(signInPath());
  }
  const { people, days, waiting } = await overview();
  return (
    <Frame wide>
      <h1>
        {people} {people === 1 ? "person is" : "people are"} registered
      </h1>
      <table>
        <thead>
          <tr>
            <th scope="col">Gathering</th>
            <th scope="col">Registered</th>
            <th scope="col">Came</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.id}>
              <th scope="row">
                <a href={`/door?day=${day.id}`}>{day.title}</a>
                <small>{showDate(day.date)}</small>
              </th>
              <td>{day.registered}</td>
              <td>
                {day.came}
                {day.walkIns > 0 && <small>{day.walkIns} without a pass</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="stack">
        <h2>Waiting for a parent or guardian</h2>
        {waiting.length ? (
          <>
            <p>Email them, and press the button once they say yes. The door won’t let these people in before that.</p>
            <ul className="rows">
              {waiting.map((person) => (
                <li className="line" key={person.id}>
                  <span>
                    <b>{person.name}</b>
                    <br />
                    <a href={`mailto:${encodeURIComponent(person.guardianEmail)}`}>{person.guardianEmail}</a>
                  </span>
                  <GuardianButton id={person.id} name={person.name} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>No one right now.</p>
        )}
      </div>
      <StaffPanel staff={await staffList()} always={alwaysOrganizers()} />
      {getEnv().PRACTICE_KEY && <ClearPractice />}
    </Frame>
  );
}
