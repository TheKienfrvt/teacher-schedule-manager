import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./drizzle",
  schema: "./src/data-access/d1/schema.ts",
  dialect: "sqlite",
});
