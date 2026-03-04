// Only load .env file if DATABASE_URL is not already set (i.e., local dev, not Docker)
if (!process.env.DATABASE_URL) {
  require("dotenv/config");
}
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
