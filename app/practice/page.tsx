import { notFound } from "next/navigation";
import { Frame, privatePage } from "@/components/october/frame";
import { PracticeForm } from "@/components/october/practice-form";
import { getEnv, isOpen } from "@/lib/october/env";

export const metadata = { title: "Practice", ...privatePage };
export default function Practice() {
  if (!isOpen() || !getEnv().PRACTICE_KEY) notFound();
  return (
    <Frame>
      <h1>Try it as anyone</h1>
      <p>Sign in by email, or jump straight in as a new made-up person.</p>
      <PracticeForm />
    </Frame>
  );
}
