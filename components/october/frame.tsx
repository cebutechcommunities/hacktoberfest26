import Link from "next/link";
import Image from "next/image";
import { getEnv } from "@/lib/october/env";
import "./october.css";

/** The plain frame around registration pages: just the name, so nothing distracts from the task. */
export function Frame({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/">
          <Image src="/images/brand/badge.webp" alt="" width={60} height={60} unoptimized />
          Hacktoberfest Cebu
        </Link>
      </header>
      {getEnv().PRACTICE_KEY && (
        <p className="practice">
          Practice version. Please use made-up names. <Link href="/practice">Switch person</Link>
        </p>
      )}
      <main className={wide ? "october wide" : "october"}>{children}</main>
    </>
  );
}
export const privatePage = { robots: { index: false, follow: false } };
