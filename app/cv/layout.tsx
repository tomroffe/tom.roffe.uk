import type { Metadata } from 'next';
import PrintButton from '@/app/components/print-button';
import DownloadButton from '@/app/components/download-button';
import ContentToggle from '@/app/components/short-long-toggle';
import StyleToggle from './components/style-toggle';

export const metadata: Metadata = {
  title: 'CV',
  description: 'CV of Thomas A. Roffe — Operations Manager, Lead DevOps Engineer.',
};

export default function CvLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex grow flex-col bg-white dark:bg-slate-900">
      <div className="mx-auto mt-4 flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-5 print:hidden">
        <div className="flex flex-wrap items-center gap-4">
          <ContentToggle />
          <StyleToggle />
        </div>
        <div className="flex items-center gap-1">
          <DownloadButton />
          <PrintButton />
        </div>
      </div>

      {children}
    </main>
  );
}
