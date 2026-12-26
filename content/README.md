# The words and facts on the site

Each year of Hacktoberfest Cebu is one file here. To change something on the site, change it in the file of that year.

| To change | Edit |
| --- | --- |
| A gathering's date, place or description | `gatherings` in that year's file |
| How many people came, or a link to the video | `attended` and `link` of that gathering |
| How one gathering led to the next | `flow` in that year's file |
| A write-up on Medium | `"recap": { "label": "Read the full story on Medium", "url": "https://…" }` in that year's file |
| A project | `projects` in that year's file |
| A winner | add `"award": "Best overall project"` to the project |
| What a project is about, in the team's own words | `story` of the project, one entry per paragraph |
| A team's names, roles and GitHub names | `team` and `teamName` of the project |
| A project's demo video, team photo or screenshot | `video`, `photo` and `screenshot` of the project |
| A project's links | `repo` for its code, `url` for the live version, `links` for anything else |
| Organizers and sponsors | `organizers` and `supporters` in that year's file |
| The everyday questions on the home page | `questions.json` |

Every project gets its own page, at the year and its `slug`, such as `/2025/totoo-ba-ito`. Don't change a `slug` later, because links to the page would break.

The site leaves out anything that isn't filled in, so an unfinished file still gives a good page. Only write what is confirmed.

## Starting a new year

The home page is always about the newest year.

1. Copy the newest file, name it after the new year, and replace what's in it. `"projects": []` is fine until there are projects. Keep the four `step` texts if the month works the same way.
2. Add the new file to the two lists at the top of `lib/editions.ts`.

The year before keeps its own page, with its gatherings, projects, winners and sponsors. A year gets that page the day after its last gathering.
