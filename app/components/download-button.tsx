'use client';

import { usePathname } from 'next/navigation';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { useCvStyle } from '@/app/cv/hooks/use-cv-style';

export default function DownloadButton() {
  const pathname = usePathname();
  const [style] = useCvStyle();

  if (pathname !== '/cv') return null;

  return (
    <a
      href={`/tom-roffe-cv-${style}.pdf`}
      download
      title={`Download ${style} CV as PDF`}
      aria-label={`Download ${style} CV as PDF`}
      className="print:hidden inline-flex cursor-pointer items-center rounded-lg p-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      <ArrowDownTrayIcon className="w-4.5 h-4.5 stroke-2" />
    </a>
  );
}
