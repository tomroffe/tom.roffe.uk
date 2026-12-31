import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { passkey } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import PasskeyList from "./passkey-list";

export default async function PasskeysPage() {
  await requireAdmin();
  const rows = await getDb()
    .select({
      id: passkey.id,
      name: passkey.name,
      createdAt: passkey.createdAt,
    })
    .from(passkey)
    .orderBy(asc(passkey.createdAt));

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">
        Passkeys
      </h1>
      <p className="mb-6 text-sm">
        Keep at least two, on different devices, so losing one does not lock you
        out.
      </p>
      <PasskeyList
        passkeys={rows.map((row) => ({
          id: row.id,
          name: row.name || "Unnamed passkey",
          added: row.createdAt?.toLocaleDateString("en-GB") ?? "",
        }))}
      />
    </>
  );
}
