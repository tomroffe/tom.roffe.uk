export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { migrateWithRetry } = await import("./db/migrate");
  // Not awaited: the static pages must work without the database.
  void migrateWithRetry();
}
