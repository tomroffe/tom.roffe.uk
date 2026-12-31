import { z } from "zod";
import type { Bullets, CvData } from "@/app/cv/data";

// Two versions of the same shape. A draft may be unfinished, so autosave never
// refuses it. Publishing needs the required fields.

const list = z.array(z.string().max(5000)).max(500);
const optionalText = z.string().max(500).optional();
const loose = () => z.string().max(500);

function build(required: (message: string) => z.ZodString) {
  const bullets = z.object({
    short: list.optional(),
    long: list.optional(),
    shared: list.optional(),
  });
  const group = z.object({
    label: required("Add a name for this group"),
    items: list,
  });
  const section = z.object({
    title: required("Add a name for this group"),
    groups: z.array(group).optional(),
    items: list.optional(),
  });
  const engagement = z.object({
    id: z.string().min(1).max(100),
    client: required("Add the client"),
    role: required("Add the role"),
    dates: required("Add the dates"),
    bullets,
  });
  const job = z.object({
    id: z.string().min(1).max(100),
    company: required("Add the company"),
    role: optionalText,
    dates: required("Add the dates"),
    footnoteMark: z.boolean().optional(),
    bullets: bullets.optional(),
    engagements: z
      .array(engagement)
      .max(200)
      .refine(uniqueIds, "Two engagements share an id")
      .optional(),
  });
  return z.object({
    name: required("Add your name"),
    title: required("Add your job title"),
    contact: z.object({
      phoneDisplay: loose(),
      phoneTel: loose(),
      email: loose(),
      website: loose(),
      websiteHref: loose().regex(
        /^(https?:\/\/.*)?$/,
        "Start the link with https://",
      ),
      printAddress: list,
    }),
    education: z.object({
      degree: z.object({
        title: loose(),
        institution: loose(),
        note: optionalText,
      }),
      training: z
        .array(
          z.object({
            name: required("Add the name of the course"),
            note: optionalText,
          }),
        )
        .max(200),
    }),
    hobbies: list,
    languages: list,
    platforms: z.array(group).max(100),
    software: z.array(section).max(100),
    cloud: z.array(section).max(100),
    cloudNative: list,
    dataScience: list,
    otherSkills: list,
    jobs: z.array(job).max(200).refine(uniqueIds, "Two roles share an id"),
  });
}

const uniqueIds = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;

export const cvSchema: z.ZodType<CvData> = build((message) =>
  z.string().max(500).regex(/\S/, message),
);

const draftShape = build(loose);
export const cvDraftSchema: z.ZodType<CvData> = draftShape.extend({
  contact: draftShape.shape.contact.extend({ websiteHref: loose() }),
});

/** Leaves out blank list entries and empty optional fields. */
export function cleanCv(cv: CvData): CvData {
  const list = (items: string[]) => items.filter((item) => item.trim());
  const bullets = (value: Bullets): Bullets => {
    const clean: Bullets = {};
    for (const key of ["short", "long", "shared"] as const) {
      const items = list(value[key] ?? []);
      if (items.length) clean[key] = items;
    }
    return clean;
  };
  const note = <T extends { note?: string }>({ note: text, ...rest }: T) =>
    text?.trim() ? { ...rest, note: text } : rest;
  const groups = <T extends { items?: string[] }>(items: T[]) =>
    items.map((item) =>
      item.items ? { ...item, items: list(item.items) } : item,
    );

  return {
    ...cv,
    contact: { ...cv.contact, printAddress: list(cv.contact.printAddress) },
    education: {
      degree: note(cv.education.degree) as CvData["education"]["degree"],
      training: cv.education.training.map(
        (course) => note(course) as CvData["education"]["training"][number],
      ),
    },
    hobbies: list(cv.hobbies),
    languages: list(cv.languages),
    platforms: groups(cv.platforms),
    software: groups(cv.software),
    cloud: groups(cv.cloud),
    cloudNative: list(cv.cloudNative),
    dataScience: list(cv.dataScience),
    otherSkills: list(cv.otherSkills),
    jobs: cv.jobs.map(
      ({ id, company, role, dates, footnoteMark, engagements, ...job }) => ({
        id,
        company,
        // A company with several engagements often has no role of its own.
        ...(role?.trim() && { role }),
        dates,
        ...(footnoteMark && { footnoteMark }),
        ...(job.bullets && { bullets: bullets(job.bullets) }),
        ...(engagements?.length && {
          engagements: engagements.map((engagement) => ({
            ...engagement,
            bullets: bullets(engagement.bullets),
          })),
        }),
      }),
    ),
  };
}
