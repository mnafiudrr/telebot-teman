import { pgTable, serial, varchar, text, timestamp } from "drizzle-orm/pg-core";
import { bigint } from "drizzle-orm/pg-core";

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").notNull(),
  language_code: varchar("language_code", { length: 10 }).default("ID").notNull(),
  owner_id: bigint("owner_id", { mode: "number" }),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
