import { pgTable, integer, varchar, text, timestamp, bigint } from "drizzle-orm/pg-core";
import { roles } from "./role";

export const users = pgTable("users", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  first_name: varchar("first_name", { length: 255 }),
  last_name: varchar("last_name", { length: 255 }),
  username: varchar("username", { length: 255 }),
  default_role_id: integer("default_role_id").references(() => roles.id),
  language_code: varchar("language_code", { length: 10 }),
  memory: text("memory"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
