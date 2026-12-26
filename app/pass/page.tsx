import Link from "next/link";
import qrcode from "qrcode-generator";
import { notFound, redirect } from "next/navigation";
import { Frame, privatePage } from "@/components/october/frame";
import { LeaveButton } from "@/components/october/leave-button";
import { isOpen } from "@/lib/october/env";
import { dayOf, showDate } from "@/lib/october/program";
import { currentSession } from "@/lib/october/session";
import { personOf } from "@/lib/october/store";

export const metadata = { title: "Your pass", ...privatePage };

function Code({ text }: { text: string }) {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  let path = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  return (
    <svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label="Your QR code" shapeRendering="crispEdges">
      <path fill="#fff" d={`M-4-4h${size + 8}v${size + 8}h-${size + 8}z`} />
      <path fill="#0b3325" d={path} />
    </svg>
  );
}

export default async function Pass() {
  if (!isOpen()) notFound();
  const session = await currentSession();
  const person = session && (await personOf(session.id));
  if (!person) redirect("/register");
  return (
    <Frame>
      <div className="pass">
        <Code text={person.code} />
        <h1>{person.name}</h1>
        <p>{person.days.map((id) => showDate(dayOf(id)!.date).split(", ")[1]).join(", ")}</p>
      </div>
      <p>Show this at the door. It’s the same pass all month, and a screenshot works without signal.</p>
      {person.waiting && (
        <p className="tell">Your place is kept. Your parent or guardian still has to say yes before you can come in.</p>
      )}
      <p>
        <Link href="/register">Change my answers</Link>
      </p>
      <LeaveButton />
    </Frame>
  );
}
