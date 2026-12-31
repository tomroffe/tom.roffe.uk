import { and, asc, desc, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { activity, passkey, session } from "@/db/schema";
import { ADMIN_ID, requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/time";
import { describeUserAgent } from "@/lib/user-agent";
import { Card, Notice, PageHeader } from "../../ui/elements";
import { DeviceList, PasskeyList } from "./account-lists";

export default async function AccountPage() {
  const current = await requireAdmin();
  const [passkeys, sessions, log] = await Promise.all([
    getDb()
      .select({
        id: passkey.id,
        name: passkey.name,
        createdAt: passkey.createdAt,
        lastUsedAt: passkey.lastUsedAt,
      })
      .from(passkey)
      .orderBy(asc(passkey.createdAt)),
    // The token is left out: it must never reach the page.
    getDb()
      .select({
        id: session.id,
        userAgent: session.userAgent,
        ipAddress: session.ipAddress,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      })
      .from(session)
      .where(
        and(eq(session.userId, ADMIN_ID), gt(session.expiresAt, new Date())),
      )
      .orderBy(desc(session.updatedAt)),
    getDb()
      .select()
      .from(activity)
      .orderBy(desc(activity.createdAt))
      .limit(100),
  ]);

  return (
    <>
      <PageHeader
        title="Account"
        description="How you sign in, where you are signed in and what has happened."
      />
      {passkeys.length < 2 && (
        <Notice>
          You have only one passkey. Add another on a different device, so
          losing one does not lock you out.
        </Notice>
      )}
      <div className="flex flex-col gap-5">
        <Card title="Passkeys">
          <PasskeyList
            passkeys={passkeys.map((item) => ({
              id: item.id,
              name: item.name || "Unnamed passkey",
              added: item.createdAt ? formatDateTime(item.createdAt) : null,
              lastUsed: item.lastUsedAt
                ? formatDateTime(item.lastUsedAt)
                : null,
            }))}
          />
        </Card>
        <Card title="Signed-in devices">
          <DeviceList
            devices={sessions.map((item) => ({
              id: item.id,
              name: describeUserAgent(item.userAgent),
              ip: item.ipAddress || null,
              since: formatDateTime(item.createdAt),
              active: formatDateTime(item.updatedAt),
              current: item.id === current.id,
            }))}
          />
        </Card>
        <Card title="Recent activity">
          <p className="mb-3 text-sm">Kept for 90 days.</p>
          <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto text-sm">
            {log.map((item) => (
              <li key={item.id} className="flex flex-wrap gap-x-3">
                <span className="w-40 shrink-0 text-slate-500 dark:text-slate-400">
                  {formatDateTime(item.createdAt)}
                </span>
                <span className="min-w-0 break-words">{item.text}</span>
              </li>
            ))}
            {!log.length && <li>Nothing yet.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
