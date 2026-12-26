import Image from "next/image";
import type { Edition } from "@/lib/editions";

export function SupporterCredits({ year, organizers = [], supporters = [] }: { year: number } & Pick<Edition, "organizers" | "supporters">) {
  return (
    <section className="dark" id="supporters">
      <h2>Who made {year} happen</h2>
      {organizers.length > 0 && (
        <ul className="organizers">
          {organizers.map((organizer) => (
            <li key={organizer.name}>
              <a href={organizer.href}>
                <Image src={organizer.logo} alt="" width={organizer.width} height={organizer.height} unoptimized />
                {organizer.name}
              </a>
            </li>
          ))}
        </ul>
      )}
      <dl className="supporters">
        {supporters.map((group) => (
          <div key={group.label}>
            <dt>{group.label}</dt>
            <dd>
              {group.members.map((member) =>
                member.href ? (
                  <a key={member.name} href={member.href}>
                    {member.name}
                  </a>
                ) : (
                  <span key={member.name}>{member.name}</span>
                ),
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p>And every volunteer, mentor, speaker and contributor. Daghang salamat.</p>
    </section>
  );
}
