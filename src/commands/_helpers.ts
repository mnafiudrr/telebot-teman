import { db } from "../db/pg";
import { users } from "../db/pg/models/user";
import { roles } from "../db/pg/models/role";
import { eq, isNull } from "drizzle-orm";
import type { Context } from "grammy";

export type UserRow = typeof users.$inferSelect;
export type RoleRow = typeof roles.$inferSelect;

/** Gets the user record, inserting it with default role if new. */
export async function getOrCreateUser(ctx: Context): Promise<UserRow | null> {
  const tgUser = ctx.from;
  if (!tgUser) return null;

  let user = await db.query.users.findFirst({ where: eq(users.id, tgUser.id) });

  if (!user) {
    const defaultRole = await db.query.roles.findFirst({
      where: eq(roles.name, "kind person"),
    });
    const [newUser] = await db
      .insert(users)
      .values({
        id: tgUser.id,
        first_name: tgUser.first_name,
        last_name: tgUser.last_name ?? null,
        username: tgUser.username ?? null,
        default_role_id: defaultRole?.id ?? null,
      })
      .returning();
    user = newUser;
  }
  return user ?? null;
}

/** Returns the user's active role and effective language. */
export async function getUserStatus(user: UserRow) {
  const role = user.default_role_id
    ? await db.query.roles.findFirst({ where: eq(roles.id, user.default_role_id) })
    : null;
  const language = user.language_code || role?.language_code || "ID";
  return { role, language };
}

/** Builds the system prompt for the AI from the user's role and memory. */
export async function getSystemPrompt(user: UserRow, roleOverride?: RoleRow | null): Promise<string> {
  let role = roleOverride ?? null;
  if (!role && user.default_role_id) {
    role = await db.query.roles.findFirst({
      where: eq(roles.id, user.default_role_id),
    }) ?? null;
  }
  const language = user.language_code || role?.language_code || "ID";
  const roleDesc = role?.description ?? "You are a helpful assistant.";
  let prompt = `${roleDesc}\n\nPlease reply in ISO 639-1 language code "${language}" unless requested otherwise.`;
  if (user.memory) prompt += `\n\nPersonal Notes about the User: ${user.memory}`;
  return prompt;
}
