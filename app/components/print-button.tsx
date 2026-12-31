'use client';

import { usePathname } from 'next/navigation';
import { PrinterIcon } from '@heroicons/react/24/outline';

export default function PrintButton() {
  const pathname = usePathname();

  if (pathname !== '/cv' && pathname !== '/admin/cv-preview') return null;

  return (
    <button
      type="button"
      title="Print CV"
      aria-label="Print CV"
      className="print:hidden inline-flex cursor-pointer items-center rounded-lg p-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
      onClick={() => window.print()}
    >
      <PrinterIcon className="w-4.5 h-4.5 stroke-2" />
    </button>
  );
}
