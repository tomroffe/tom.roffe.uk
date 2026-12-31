"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightStartOnRectangleIcon,
  ArrowTopRightOnSquareIcon,
  Bars3Icon,
  DocumentTextIcon,
  HomeIcon,
  IdentificationIcon,
  PhotoIcon,
  UserCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { authClient } from "@/lib/auth-client";

const GROUPS = [
  { links: [{ href: "/admin", label: "Overview", icon: HomeIcon }] },
  {
    title: "Content",
    links: [
      { href: "/admin/posts", label: "Posts", icon: DocumentTextIcon },
      { href: "/admin/images", label: "Images", icon: PhotoIcon },
      { href: "/admin/cv", label: "CV", icon: IdentificationIcon },
    ],
  },
  {
    title: "Settings",
    links: [{ href: "/admin/account", label: "Account", icon: UserCircleIcon }],
  },
];

const row = (active = false) =>
  `flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
    active
      ? "bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
  }`;

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const MenuIcon = open ? XMarkIcon : Bars3Icon;

  const signOut = async () => {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <nav
      aria-label="Admin"
      className="shrink-0 pt-4 md:w-52 md:border-r md:border-slate-200 md:py-8 md:pr-4 md:dark:border-slate-800"
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="admin-menu"
        className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 md:hidden dark:border-slate-600 dark:text-slate-100"
      >
        <MenuIcon className="size-5" />
        Admin menu
      </button>
      <div
        id="admin-menu"
        className={`${open ? "flex" : "hidden"} mt-3 flex-col gap-5 md:sticky md:top-24 md:mt-0 md:flex`}
      >
        {GROUPS.map(({ title, links }) => (
          <div key={title ?? "top"}>
            {title && (
              <p className="mb-1 px-3 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                {title}
              </p>
            )}
            {links.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href ||
                (href !== "/admin" && pathname.startsWith(`${href}/`));
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={row(active)}
                >
                  <Icon className="size-5" />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <a href="/" target="_blank" className={row()}>
            <ArrowTopRightOnSquareIcon className="size-5" />
            View site
          </a>
          <button type="button" onClick={signOut} className={row()}>
            <ArrowRightStartOnRectangleIcon className="size-5" />
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
