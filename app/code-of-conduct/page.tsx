import { Header, Footer, facebook } from "@/components/site-chrome";
import { siteOrigin, socialMetadata } from "@/lib/seo";

const description = "How we treat each other at Hacktoberfest Cebu, and what to do when something goes wrong.";

export const metadata = {
  title: "Code of conduct",
  description,
  alternates: { canonical: `${siteOrigin}/code-of-conduct` },
  ...socialMetadata("Code of conduct | Hacktoberfest Cebu", description, "/code-of-conduct"),
};

// Carried over from the original site, shortened, with the same commitments.
export default function CodeOfConduct() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <section className="conduct after-hero">
          <div>
            <h1>Code of conduct</h1>
            <p>
              Hacktoberfest Cebu is a harassment-free experience for everyone, regardless of age, body size, disability,
              ethnicity, sex characteristics, gender identity and expression, level of experience, education,
              socio-economic status, nationality, personal appearance, race, religion, or sexual identity and orientation.
            </p>
          </div>
          <div>
            <h2>What we expect</h2>
            <ul>
              <li>Be respectful. Disagreeing is no excuse for poor manners.</li>
              <li>Welcome and support people of all backgrounds, and use inclusive language.</li>
              <li>Work together, share what you know, and help others learn.</li>
              <li>Stay professional, in person and online.</li>
              <li>Respect that others see and experience things differently.</li>
            </ul>
          </div>
          <div>
            <h2>What isn’t acceptable</h2>
            <ul>
              <li>Violence, threats, or violent language against another person</li>
              <li>Sexist, racist, homophobic, transphobic, ableist or otherwise discriminatory jokes and language</li>
              <li>Posting or showing sexually explicit or violent material</li>
              <li>Personal insults</li>
              <li>Photographing or recording people, or sharing their personal details, without their consent</li>
              <li>Physical contact without consent, or unwelcome sexual attention</li>
              <li>Intimidating, stalking or following anyone, online or in person</li>
              <li>Repeatedly disrupting talks or events</li>
              <li>Encouraging any of the above</li>
            </ul>
          </div>
          <div>
            <h2>If something happens</h2>
            <p>
              At an event, find an organizer or volunteer, or go to the registration desk. Afterwards, message{" "}
              <a href={facebook}>Cebu Tech Communities on Facebook</a>. Reports are handled with discretion and kept
              confidential.
            </p>
          </div>
          <div>
            <h2>What organizers may do</h2>
            <p>
              Anyone asked to stop is expected to stop right away. Organizers may warn someone, suspend or remove them from
              the event, ban them from future ones, or report them to the police.
            </p>
          </div>
          <p>
            This covers our venues, online spaces and social gatherings. It’s adapted from the{" "}
            <a href="https://www.contributor-covenant.org/">Contributor Covenant 2.1</a> and the{" "}
            <a href="https://www.rust-lang.org/policies/code-of-conduct">Rust code of conduct</a>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
