import path from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: {
      "@": root,
      // Only means something inside Next.js.
      "server-only": path.join(root, "tests", "empty.ts"),
    },
  },
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
});
