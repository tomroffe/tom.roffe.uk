import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import {
  AtSymbolIcon,
  FingerPrintIcon,
  GlobeEuropeAfricaIcon,
  IdentificationIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import CopyButton from "@/app/components/copy-button";

export const metadata: Metadata = {
  title: "Identity",
  description: "Tom Roffe's GPG key, fingerprint and how to look it up.",
};

const LOOKUP_COMMAND =
  "gpg -v --auto-key-locate clear,wkd,local --locate-keys tom@roffe.uk";

const card =
  "rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-700 dark:bg-slate-800";
const heading =
  "flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white";
const download =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:border-sky-600 hover:text-sky-700 dark:border-slate-600 dark:hover:border-sky-400 dark:hover:text-sky-300";

export default async function IdentityPage() {
  const key = await readFile(
    path.join(process.cwd(), "public", "tom.roffe.asc"),
    "utf8",
  );

  return (
    <main className="mx-auto w-full max-w-3xl grow space-y-6 px-4 py-10 text-slate-700 dark:text-slate-300">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        Identity
      </h1>

      <section className={card}>
        <h2 className={heading}>
          <GlobeEuropeAfricaIcon className="size-6 text-sky-600 dark:text-sky-400" />
          Web Key Directory
        </h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <code className="min-w-0 grow overflow-x-auto rounded-lg bg-slate-100 px-3 py-2.5 text-xs whitespace-nowrap dark:bg-slate-900">
            {LOOKUP_COMMAND}
          </code>
          <CopyButton text={LOOKUP_COMMAND} label="Copy lookup command" />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          GPG &ge; 2.1.12
        </p>
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading}>
            <LockClosedIcon className="size-6 text-sky-600 dark:text-sky-400" />
            GPG key
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={key} label="Copy public key" />
            <a href="/tom.roffe.asc" download className={download}>
              ASCII .asc
            </a>
            <a href="/tom.roffe.gpg" download className={download}>
              Binary .gpg
            </a>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          <li className="flex items-center gap-2">
            <IdentificationIcon className="size-5 shrink-0 text-slate-400" />
            <span>
              tom
              <AtSymbolIcon className="inline-block size-4" />
              roffe•uk
            </span>
          </li>
          <li className="flex items-center gap-2">
            <IdentificationIcon className="size-5 shrink-0 text-slate-400" />
            <span>
              tom•roffe
              <AtSymbolIcon className="inline-block size-4" />
              gmail•com
            </span>
          </li>
          <li className="flex items-center gap-2">
            <FingerPrintIcon className="size-5 shrink-0 text-slate-400" />
            <span className="font-mono text-sm">
              1843 654C 3778 DFC5 710D E46B 9324 5156 BA84 3713
            </span>
          </li>
        </ul>

        <pre
          tabIndex={0}
          aria-label="Public key"
          className="mt-5 max-h-80 overflow-auto rounded-lg bg-slate-100 p-4 text-xs leading-relaxed dark:bg-slate-900"
        >
          {key}
        </pre>
      </section>
    </main>
  );
}
