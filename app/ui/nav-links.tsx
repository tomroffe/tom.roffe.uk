"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AcademicCapIcon,
  Bars3Icon,
  IdentificationIcon,
  NewspaperIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

const links = [
  { name: "Blog", href: "/blog", icon: NewspaperIcon },
  { name: "CV", href: "/cv", icon: AcademicCapIcon },
  { name: "Identity", href: "/identity", icon: IdentificationIcon },
];

export default function NavLinks() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const MenuIcon = open ? XMarkIcon : Bars3Icon;

  return (
    <nav aria-label="Main" className="order-last sm:order-none sm:mr-auto">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="main-menu"
        aria-label="Menu"
        className="block cursor-pointer rounded-lg p-2 text-slate-600 hover:bg-slate-100 sm:hidden dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <MenuIcon className="size-6" />
      </button>
      <ul
        id="main-menu"
        className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-1 border-b border-slate-200 bg-white p-3 shadow-lg sm:static sm:flex sm:flex-row sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none dark:border-slate-800 dark:bg-slate-900 sm:dark:bg-transparent`}
      >
        {links.map(({ name, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                  active
                    ? "bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="size-5" />
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
