import { redirect } from "next/navigation";
import { connection } from "next/server";
import { authConfigured, isAdmin } from "@/lib/auth";
import LoginForm from "./login-form";

export default async function AdminLoginPage() {
  await connection();
  const configured = authConfigured();
  if (configured && (await isAdmin())) redirect("/admin/posts");

  return (
    <main className="mx-auto w-full max-w-sm grow px-4 py-16">
      <h1 className="mb-6 text-2xl font-bold text-slate-900 dark:text-white">
        Admin sign in
      </h1>
      {configured ? (
        <LoginForm />
      ) : (
        <p className="text-slate-600 dark:text-slate-300">
          Admin sign-in is not set up on this server.
        </p>
      )}
    </main>
  );
}
