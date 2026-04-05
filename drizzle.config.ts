import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

dotenv.config();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/pg/models",
  out: "./src/db/pg/migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
