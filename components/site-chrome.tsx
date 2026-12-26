import Link from "next/link";
import Image from "next/image";
import { currentYear, years } from "@/lib/editions";
import { skyline } from "@/lib/skyline";

export const facebook = "https://www.facebook.com/cebutechcommunities";

export function Header({ year }: { year?: number }) {
  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <Image src="/images/brand/badge.webp" alt="" width={60} height={60} unoptimized />
        Hacktoberfest Cebu
      </Link>
      {year ? (
        <nav aria-label="Years">
          {years.map((each) => (
            <Link key={each} href={each === currentYear ? "/" : `/${each}`} aria-current={each === year ? "page" : undefined}>
              {each}
            </Link>
          ))}
        </nav>
      ) : (
        <nav aria-label="Main">
          <a href="#participate">Take part</a>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <>
      <section className="dark join" id="participate">
        <h2>There’s a place for you</h2>
        <ul className="ways">
          <li>
            <h3>You’ve never built anything</h3>
            <p>Come on your own and bring a question. You can code, design, write or test, and someone will show you how.</p>
          </li>
          <li>
            <h3>You build things already</h3>
            <p>Bring a project, or help a team get unstuck. Professionals come here to learn too.</p>
          </li>
          <li>
            <h3>You run a community or company</h3>
            <p>Give a workshop, lend a venue or mentor the teams. Volunteers run this, so every bit helps.</p>
          </li>
        </ul>
        <div className="actions">
          <a className="go light" href={facebook}>
            Follow us for the next dates
          </a>
          <a href="https://www.getcebby.com/events">Find a tech event in Cebu before then</a>
        </div>
        <svg
          className="sky"
          viewBox="0 30 1800 265"
          role="img"
          aria-label="Line drawing of the Cebu-Cordova bridge, Magellan’s Cross, Fort San Pedro, a jeepney and a guitar"
          dangerouslySetInnerHTML={{ __html: skyline }}
        />
      </section>
      <footer className="site-footer">
        <p>
          By <a href="https://cebutechcommunities.org">Cebu Tech Communities</a>, as part of the global{" "}
          <a href="https://hacktoberfest.com/">Hacktoberfest</a>.
        </p>
        <nav aria-label="Footer">
          <a href={facebook}>Facebook</a>
          <a href="https://github.com/cebutechcommunities">GitHub</a>
          <Link href="/code-of-conduct">Code of conduct</Link>
        </nav>
      </footer>
    </>
  );
}
