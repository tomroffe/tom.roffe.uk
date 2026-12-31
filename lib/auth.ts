import "server-only";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { logActivity } from "./activity";
import { SETUP_COOKIE, setupCookieValid, setupToken } from "./setup-token";
import { describeUserAgent } from "./user-agent";

/** Created by db/migrations/0001_admin_user.sql. */
export const ADMIN_ID = "admin";

/** How recently you must have signed in to add another passkey. */
const FRESH_SESSION_MS = 60 * 60 * 1000;

export function authConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL &&
    process.env.BETTER_AUTH_SECRET &&
    process.env.BETTER_AUTH_URL,
  );
}

export async function hasPasskey(): Promise<boolean> {
  const rows = await getDb()
    .select({ id: schema.passkey.id })
    .from(schema.passkey)
    .limit(1);
  return rows.length > 0;
}

function readCookie(header: string | null | undefined, name: string) {
  return header
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/** First passkey only: needs the setup cookie, and no passkey may exist. */
async function assertSetupAllowed(requestHeaders: Headers | undefined) {
  const token = setupToken();
  const cookie = readCookie(requestHeaders?.get("cookie"), SETUP_COOKIE);
  const allowed =
    token &&
    setupCookieValid(cookie, token, process.env.BETTER_AUTH_SECRET!) &&
    !(await hasPasskey());
  if (!allowed) {
    throw new APIError("FORBIDDEN", { message: "Setup is not available" });
  }
}

function createAuth() {
  if (!authConfigured()) throw new Error("Admin login is not configured");
  const url = new URL(process.env.BETTER_AUTH_URL!);

  return betterAuth({
    appName: "Tom Roffe",
    baseURL: url.origin,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    telemetry: { enabled: false },
    // Done in app/admin/(dashboard)/account/actions.ts instead, which never
    // removes the last passkey.
    disabledPaths: ["/passkey/delete-passkey", "/passkey/update-passkey"],
    session: { expiresIn: 7 * 24 * 60 * 60 },
    // In the database, so both servers count together.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/passkey/verify-authentication": { window: 60, max: 10 },
        "/passkey/verify-registration": { window: 60, max: 10 },
      },
    },
    // HAProxy always sets X-Real-IP itself, so a visitor cannot forge it.
    advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } },
    databaseHooks: {
      user: {
        create: {
          before: async () => {
            throw new APIError("FORBIDDEN", { message: "Sign-up is disabled" });
          },
        },
      },
    },
    plugins: [
      passkey({
        rpID: url.hostname,
        rpName: "Tom Roffe",
        origin: url.origin,
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
        registration: {
          requireSession: false,
          // Called only when nobody is signed in.
          resolveUser: async ({ ctx }) => {
            await assertSetupAllowed(ctx.headers);
            return { id: ADMIN_ID, name: "Tom Roffe" };
          },
          // Called for every new passkey, just before it is saved.
          afterVerification: async ({ ctx }) => {
            const current = await getAuth().api.getSession({
              headers: ctx.headers ?? new Headers(),
            });
            if (!current) {
              await assertSetupAllowed(ctx.headers);
              await logActivity("Created the first passkey");
              return;
            }
            const age = Date.now() - current.session.createdAt.getTime();
            if (age > FRESH_SESSION_MS) {
              throw new APIError("FORBIDDEN", {
                message: "Sign out and in again before adding a passkey",
              });
            }
            await logActivity("Added a passkey");
          },
        },
        authentication: {
          afterVerification: async ({ ctx, clientData }) => {
            await getDb()
              .update(schema.passkey)
              .set({ lastUsedAt: new Date() })
              .where(eq(schema.passkey.credentialID, clientData.id));
            const device = describeUserAgent(ctx.headers?.get("user-agent"));
            const ip = ctx.headers?.get("x-real-ip");
            await logActivity(
              `Signed in with ${device}${ip ? ` from ${ip}` : ""}`,
            );
          },
        },
      }),
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

/** Created on first use, so the build needs no secrets. */
export function getAuth(): Auth {
  return (instance ??= createAuth());
}

const ACTIVE_EVERY_MS = 5 * 60 * 1000;

/** The signed-in session, or null. */
export async function adminSession() {
  // Never decided while building, where there are no secrets or visitors.
  await connection();
  if (!authConfigured()) return null;
  const current = await getAuth().api.getSession({ headers: await headers() });
  if (current?.user.id !== ADMIN_ID) return null;
  const { session } = current;
  // Shown as "last active" on the account page.
  if (Date.now() - session.updatedAt.getTime() > ACTIVE_EVERY_MS) {
    await getDb()
      .update(schema.session)
      .set({ updatedAt: new Date() })
      .where(eq(schema.session.id, session.id));
  }
  return session;
}

export const isAdmin = async () => (await adminSession()) !== null;

/** Every admin page and action calls this itself. */
export async function requireAdmin() {
  return (await adminSession()) ?? redirect("/admin/login");
}
