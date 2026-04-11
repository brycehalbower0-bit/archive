import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./server/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    // Credentials are only used by drizzle-kit studio/push — not by the runtime
    // migrator, which reads the generated SQL files from ./drizzle/.
    url: process.env.DATABASE_URL ?? "./data/app.db",
  },
});
