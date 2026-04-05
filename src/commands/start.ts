import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser, getUserStatus } from "./_helpers";
import { roles } from "../db/pg/models/role";
import { db } from "../db/pg";
import { isNull } from "drizzle-orm";

export function registerStart(bot: Bot<MyContext>) {
  bot.command("start", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const { role, language } = await getUserStatus(user);
    const globalRoles = await db.query.roles.findMany({ where: isNull(roles.owner_id) });
    const roleNames = globalRoles.map((r) => r.name).join(", ");

    await ctx.reply(
      `🤖 *Welcome to Tele-Role Bot!*\n\n` +
        `📌 *Your current role:* ${role?.name ?? "none"}\n` +
        `🌐 *Your current language:* ${language} (ISO 639-1)\n\n` +
        `🎭 *Available global roles:* ${roleNames}\n\n` +
        `Type /help to see all commands.`,
      { parse_mode: "Markdown" }
    );
  });
}
