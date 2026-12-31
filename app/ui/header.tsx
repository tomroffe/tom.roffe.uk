import Link from "next/link";
import { DarkThemeToggle } from "flowbite-react";
import NavLinks from "@/app/ui/nav-links";
import TARLogo from "@/app/ui/tar-logo";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        <Link
          href="/"
          className="mr-auto flex items-center gap-3 text-lg font-bold text-slate-900 sm:mr-4 dark:text-white"
        >
          <TARLogo className="size-10 rounded-full bg-slate-200 p-2 dark:bg-slate-300" />
          Tom Roffe
        </Link>
        <NavLinks />
        <DarkThemeToggle />
      </div>
    </header>
  );
}
