import raw from "./data.json";

export type Bullets = {
  short?: string[];
  long?: string[];
  shared?: string[];
};

export type Engagement = {
  id: string;
  client: string;
  role: string;
  dates: string;
  bullets: Bullets;
};

export type Job = {
  id: string;
  company: string;
  role?: string;
  dates: string;
  footnoteMark?: boolean;
  bullets?: Bullets;
  engagements?: Engagement[];
};

export type Contact = {
  phoneDisplay: string;
  phoneTel: string;
  email: string;
  website: string;
  websiteHref: string;
  printAddress: string[];
};

export type SkillGroup = { label: string; items: string[] };
export type SkillSection = {
  title: string;
  groups?: SkillGroup[];
  items?: string[];
};

export type Education = {
  degree: { title: string; institution: string; note?: string };
  training: { name: string; note?: string }[];
};

// Shape of the whole CV. Also mirrored by the zod schema in lib/cv-schema.ts:
// keep the two in sync.
export type CvData = {
  name: string;
  title: string;
  contact: Contact;
  education: Education;
  hobbies: string[];
  languages: string[];
  platforms: SkillGroup[];
  software: SkillSection[];
  cloud: SkillSection[];
  cloudNative: string[];
  dataScience: string[];
  otherSkills: string[];
  jobs: Job[];
};

/** Used until a CV is published from the admin area, or if that fails. */
export const fallbackCv: CvData = raw;
