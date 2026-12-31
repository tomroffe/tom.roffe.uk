import { expect, it } from "vitest";
import { fallbackCv, type CvData } from "@/app/cv/data";
import {
  cvToText,
  fromBulletList,
  joinDates,
  splitDates,
  toBulletList,
} from "@/lib/cv-format";
import { cleanCv, cvDraftSchema, cvSchema } from "@/lib/cv-schema";

const parts = fallbackCv.jobs.flatMap((job) => [
  job,
  ...(job.engagements ?? []),
]);

it("accepts the CV built into the site, unchanged", () => {
  expect(cvSchema.parse(fallbackCv)).toEqual(fallbackCv);
  expect(cleanCv(fallbackCv)).toEqual(fallbackCv);
});

it("converts every date in the CV without loss", () => {
  expect(parts.length).toBeGreaterThan(30);
  for (const { dates } of parts) {
    expect(joinDates(splitDates(dates))).toBe(dates);
  }
  expect(splitDates("May 23 ➞ March 24 (3 months rolling)")).toEqual({
    from: "May 23",
    to: "March 24",
    note: "3 months rolling",
  });
  expect(splitDates("December 2010")).toEqual({
    from: "December 2010",
    to: "",
    note: "",
  });
});

it("converts every list of bullets in the CV without loss", () => {
  for (const { bullets } of parts) {
    expect(fromBulletList(toBulletList(bullets))).toEqual(bullets ?? {});
  }
});

it("lets a draft be unfinished, but not a published CV", () => {
  const cv: CvData = {
    ...fallbackCv,
    name: " ",
    jobs: [{ id: "job-new", company: "", dates: "" }],
  };
  expect(cvDraftSchema.safeParse(cv).success).toBe(true);
  const paths = cvSchema
    .safeParse(cv)
    .error!.issues.map((issue) => issue.path.join("."));
  expect(paths).toEqual(["name", "jobs.0.company", "jobs.0.dates"]);
});

it("explains what an unfinished engagement needs", () => {
  const cv: CvData = {
    ...fallbackCv,
    jobs: [
      {
        id: "a",
        company: "A",
        dates: "2020",
        engagements: [
          { id: "b", client: "B", role: "", dates: "2020", bullets: {} },
        ],
      },
    ],
  };
  const { issues } = cvSchema.safeParse(cleanCv(cv)).error!;
  expect(issues.map((issue) => issue.message)).toEqual(["Add the role"]);
});

it("refuses website links that run scripts", () => {
  const cv = structuredClone(fallbackCv);
  cv.contact.websiteHref = "javascript:alert(1)";
  expect(cvSchema.safeParse(cv).success).toBe(false);
});

it("removes blank entries before publishing", () => {
  const cv = structuredClone(fallbackCv);
  cv.languages = ["Go", " ", ""];
  cv.jobs = [
    {
      id: "a",
      company: "A",
      role: "",
      dates: "2020",
      footnoteMark: false,
      bullets: { shared: ["", "One"] },
    },
  ];
  const clean = cleanCv(cv);
  expect(clean.languages).toEqual(["Go"]);
  expect(clean.jobs).toEqual([
    { id: "a", company: "A", dates: "2020", bullets: { shared: ["One"] } },
  ]);
});

it("mentions every role when comparing versions", () => {
  const text = cvToText(fallbackCv);
  for (const { dates } of parts) expect(text).toContain(dates);
});
