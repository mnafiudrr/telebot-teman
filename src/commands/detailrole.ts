import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser } from "./_helpers";
import { findAccessibleRole } from "../utils/validators";

export function registerDetailRole(bot: Bot<MyContext>) {
  bot.command("detailrole", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const roleName = ctx.match.trim();
    if (!roleName) return ctx.reply("Usage: /detailrole {role_name}");

    const foundRole = await findAccessibleRole(roleName, user.id);
    if (!foundRole) return ctx.reply(`❌ Role '${roleName}' not found or you don't have access.`);

    const visibility = foundRole.owner_id ? "_Private (yours)_" : "_Global_";
    await ctx.reply(
      `🎭 *Role: ${foundRole.name}*\n` +
      `🌐 Language: ${foundRole.language_code}\n` +
      `🔒 Visibility: ${visibility}\n\n` +
      `📝 *Description:*\n${foundRole.description}`,
      { parse_mode: "Markdown" }
    );
  });
}
