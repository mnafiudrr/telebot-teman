import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser } from "./_helpers";
import { db } from "../db/pg";
import { users } from "../db/pg/models/user";
import { roles } from "../db/pg/models/role";
import { eq, isNull, or } from "drizzle-orm";
import { findAccessibleRole } from "../utils/validators";

export function registerRole(bot: Bot<MyContext>) {
  bot.command("role", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const roleName = ctx.match.trim();
    if (!roleName) return ctx.reply("Usage: /role {role_name}");

    const foundRole = await findAccessibleRole(roleName, user.id);
    if (!foundRole) return ctx.reply("❌ Role not found or you don't have access to it.");

    await db.update(users).set({ default_role_id: foundRole.id }).where(eq(users.id, user.id));
    await ctx.reply(`✅ Default role changed to *${foundRole.name}*\n🌐 Language: ${foundRole.language_code}`, {
      parse_mode: "Markdown",
    });
  });
}
