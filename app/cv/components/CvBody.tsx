'use client';

import { useCvStyle } from '../hooks/use-cv-style';
import type { CvData } from '../data';
import Job from './Job';
import Sidebar, { NameBlock, ContactBlock, EducationBlock, SkillsBlock } from './Sidebar';

export default function CvBody({ cv }: { cv: CvData }) {
  const [style] = useCvStyle();

  if (style === 'simple') {
    return (
      <div className="cv-grid cv-grid-flat">
        <NameBlock cv={cv} />
        <ContactBlock cv={cv} />
        <SkillsBlock cv={cv} />
        <div className="cv-main">
          {cv.jobs.map((job) => (
            <Job key={job.id} job={job} />
          ))}
        </div>
        <EducationBlock cv={cv} />
      </div>
    );
  }

  return (
    <div className="cv-grid flex flex-col md:flex-row justify-center">
      <Sidebar cv={cv} />
      <div className="cv-main md:basis-3/4 my-4 px-1 mx-1">
        {cv.jobs.map((job) => (
          <Job key={job.id} job={job} />
        ))}
      </div>
    </div>
  );
}
