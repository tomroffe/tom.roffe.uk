import type { Bullets, CvData } from "@/app/cv/data";

// The CV stores dates as text and bullets as three lists. The editor shows
// separate date fields and one list, and these functions convert without loss.

export type Dates = { from: string; to: string; note: string };

const ARROW = " ➞ ";

/** "May 23 ➞ March 24 (3 months)" becomes its three parts. */
export function splitDates(text: string): Dates {
  const [, dates, note = ""] = /^([^]*?)(?: \(([^]*)\))?$/.exec(text)!;
  const at = dates.indexOf(ARROW);
  return at < 0
    ? { from: dates, to: "", note }
    : { from: dates.slice(0, at), to: dates.slice(at + ARROW.length), note };
}

export const joinDates = ({ from, to, note }: Dates): string =>
  (to ? from + ARROW + to : from) + (note ? ` (${note})` : "");

export type Show = "both" | "short" | "long";
export type Bullet = { text: string; show: Show };

// The order in which the CV prints them.
const LISTS = [
  ["both", "shared"],
  ["short", "short"],
  ["long", "long"],
] as const;

export const toBulletList = (bullets: Bullets = {}): Bullet[] =>
  LISTS.flatMap(([show, key]) =>
    (bullets[key] ?? []).map((text) => ({ text, show })),
  );

export function fromBulletList(list: Bullet[]): Bullets {
  const bullets: Bullets = {};
  for (const [show, key] of LISTS) {
    const items = list.filter((item) => item.show === show);
    if (items.length) bullets[key] = items.map((item) => item.text);
  }
  return bullets;
}

/** Plain text, one fact per line, for comparing two versions. */
export function cvToText(cv: CvData): string {
  const bullets = (value?: Bullets) =>
    toBulletList(value).map(
      ({ text, show }) => `  - ${show === "both" ? "" : `[${show}] `}${text}`,
    );
  const groups = (
    items: { label?: string; title?: string; items?: string[] }[],
  ) =>
    items.map(
      (group) =>
        `  ${group.label ?? group.title}: ${(group.items ?? []).join(", ")}`,
    );
  const { contact, education } = cv;
  return [
    cv.name,
    cv.title,
    `Phone: ${contact.phoneDisplay} (${contact.phoneTel})`,
    `Email: ${contact.email}`,
    `Website: ${contact.website} (${contact.websiteHref})`,
    `Address: ${contact.printAddress.join(", ")}`,
    "",
    "EXPERIENCE",
    ...cv.jobs.flatMap((job) => [
      [job.company, job.role, job.dates].filter(Boolean).join(" · ") +
        (job.footnoteMark ? " *" : ""),
      ...bullets(job.bullets),
      ...(job.engagements ?? []).flatMap((engagement) => [
        `  ${engagement.client} · ${engagement.role} · ${engagement.dates}`,
        ...bullets(engagement.bullets),
      ]),
    ]),
    "",
    "EDUCATION",
    [
      education.degree.title,
      education.degree.institution,
      education.degree.note,
    ]
      .filter(Boolean)
      .join(" · "),
    ...education.training.map((course) =>
      [course.name, course.note].filter(Boolean).join(" · "),
    ),
    "",
    "SKILLS",
    `Languages: ${cv.languages.join(", ")}`,
    "Platforms",
    ...groups(cv.platforms),
    "Software",
    ...groups(cv.software),
    "Cloud",
    ...groups(cv.cloud),
    `Cloud native: ${cv.cloudNative.join(", ")}`,
    `Data science: ${cv.dataScience.join(", ")}`,
    ...cv.otherSkills.map((skill) => `Other: ${skill}`),
    "",
    "INTERESTS",
    ...cv.hobbies,
    "",
  ].join("\n");
}
