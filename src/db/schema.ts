import { pgTable, serial, integer, varchar, text, bigint, timestamp } from "drizzle-orm/pg-core";

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").notNull(),
  language_code: varchar("language_code", { length: 10 }).default("ID").notNull(),
  owner_id: bigint("owner_id", { mode: "number" }), // Foreign key to users logically, null if global
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  first_name: varchar("first_name", { length: 255 }),
  last_name: varchar("last_name", { length: 255 }),
  username: varchar("username", { length: 255 }),
  default_role_id: integer("default_role_id").references(() => roles.id),
  language_code: varchar("language_code", { length: 10 }), // ISO 639-1, overrides role language when set
  memory: text("memory"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
