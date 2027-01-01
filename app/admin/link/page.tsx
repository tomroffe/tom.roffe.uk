import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { authConfigured, isAdmin } from "@/lib/auth";
import { LINK_COOKIE, linkGrantValid } from "@/lib/device-link";
import LinkForm from "./link-form";

export default async function LinkPage() {
  await connection();
  if (!authConfigured()) notFound();
  if (await isAdmin()) redirect("/admin/account");
  const grant = (await cookies()).get(LINK_COOKIE)?.value;

  return (
    <main className="mx-auto w-full max-w-sm grow px-4 py-16">
      <h1 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">
        Link this device
      </h1>
      <p className="mb-6 text-sm text-slate-600 dark:text-slate-300">
        On a device that is signed in, open Admin → Account and choose “Link
        another device” to get a code.
      </p>
      <LinkForm accepted={Boolean(grant && (await linkGrantValid(grant)))} />
    </main>
  );
}
