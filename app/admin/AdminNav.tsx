"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "flowbite-react";
import { authClient } from "@/lib/auth-client";

type RoleLink = { id: string; label: string };

const CV_SECTIONS = [
  { href: "/admin/contact", label: "Contact" },
  { href: "/admin/education", label: "Education" },
  { href: "/admin/skills", label: "Skills" },
  { href: "/admin/hobbies", label: "Hobbies" },
  { href: "/admin/jobs", label: "Manage roles" },
];

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block rounded-md px-3 py-1.5 text-sm ${
        active
          ? "bg-sky-50 font-medium text-sky-800 dark:bg-sky-950 dark:text-sky-200"
          : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      {label}
    </Link>
  );
}

/** `roles` is null outside development, where the CV cannot be edited. */
export default function AdminNav({ roles }: { roles: RoleLink[] | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <nav
      aria-label="Admin"
      className="flex shrink-0 flex-col gap-4 border-b border-slate-200 py-6 md:w-56 md:border-r md:border-b-0 md:pr-3 dark:border-slate-800"
    >
      <div className="flex flex-col gap-0.5">
        <NavLink
          href="/admin/posts"
          label="Posts"
          active={pathname.startsWith("/admin/posts")}
        />
        <NavLink
          href="/admin/passkeys"
          label="Passkeys"
          active={pathname === "/admin/passkeys"}
        />
      </div>

      {roles && (
        <div className="flex flex-col gap-0.5">
          <h2 className="px-3 text-sm font-semibold text-slate-900 dark:text-white">
            CV editor
          </h2>
          <p className="px-3 pb-1 text-xs text-slate-500">
            Writes to app/cv/data.json
          </p>
          {[
            ...CV_SECTIONS,
            ...roles.map((role) => ({
              href: `/admin/jobs/${role.id}`,
              label: role.label,
            })),
          ].map((link) => (
            <NavLink
              key={link.href}
              {...link}
              active={pathname === link.href}
            />
          ))}
        </div>
      )}

      <div className="px-3">
        <Button type="button" color="light" size="sm" onClick={signOut}>
          Sign out
        </Button>
      </div>
    </nav>
  );
}
