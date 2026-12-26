import { notFound } from "next/navigation";
import { Frame, privatePage } from "@/components/october/frame";
import { SignInForm } from "@/components/october/sign-in-form";
import { canSend } from "@/lib/october/codes";
import { getEnv, isOpen } from "@/lib/october/env";

export const metadata = { title: "Sign in", ...privatePage };
export default function SignIn() {
  if (!isOpen() || !(canSend() || getEnv().PRACTICE_KEY)) notFound();
  return (
    <Frame>
      <h1>Start with your email</h1>
      <p>We send you a code, so there’s no password to remember. Use the same email all month.</p>
      <SignInForm practice={Boolean(getEnv().PRACTICE_KEY)} />
    </Frame>
  );
}
