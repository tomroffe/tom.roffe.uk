import { notFound } from "next/navigation";
import { connection } from "next/server";
import { authConfigured, hasPasskey } from "@/lib/auth";
import { setupToken } from "@/lib/setup-token";
import SetupForm from "./setup-form";

export default async function SetupPage() {
  await connection();
  if (!authConfigured() || !setupToken() || (await hasPasskey())) notFound();

  return (
    <main className="mx-auto w-full max-w-sm grow px-4 py-16">
      <h1 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">
        Create the first passkey
      </h1>
      <p className="mb-6 text-sm text-slate-600 dark:text-slate-300">
        Enter the server&apos;s ADMIN_SETUP_TOKEN. This page closes as soon as a
        passkey exists.
      </p>
      <SetupForm />
    </main>
  );
}
