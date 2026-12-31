import type { Metadata } from 'next';
import { getCv } from '@/lib/cv';
import CvView from './components/CvView';

export async function generateMetadata(): Promise<Metadata> {
  const { name, title } = await getCv();
  return {
    title: 'CV',
    description: `CV of ${name} — ${title.replaceAll(' · ', ', ')}.`,
  };
}

export default async function CvPage() {
  return <CvView cv={await getCv()} />;
}
