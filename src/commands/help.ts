import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser, getUserStatus } from "./_helpers";
import { roles } from "../db/pg/models/role";
import { db } from "../db/pg";
import { isNull, eq } from "drizzle-orm";

export function registerHelp(bot: Bot<MyContext>) {
  bot.command("help", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const { role, language } = await getUserStatus(user);
    const globalRoles = await db.query.roles.findMany({ where: isNull(roles.owner_id) });
    const userRoles = await db.query.roles.findMany({ where: eq(roles.owner_id, user.id) });

    const allRoleNames = [
      ...globalRoles.map((r) => `  • ${r.name} _(global)_`),
      ...userRoles.map((r) => `  • ${r.name} _(yours)_`),
    ].join("\n");

    const helpText =
      `🤖 *Tele-Role Bot — Help*\n\n` +
      `📌 *Active role:* ${role?.name ?? "none"}\n` +
      `🌐 *Active language:* ${language} (ISO 639-1)\n\n` +
      `*🎭 Available Roles:*\n${allRoleNames}\n\n` +
      `*📋 Commands:*\n` +
      `/start — Welcome & status\n` +
      `/help — Show this message\n` +
      `/role {role\\_name} — Switch your default role\n` +
      `/detailrole {role\\_name} — View full details of a role\n` +
      `/lang {ISO639-1} — Change your reply language (e.g. EN, ID, JA, KO)\n` +
      `/rewrite {text} — Rewrite text in your active role's style\n` +
      `/rewrite -role={role\\_name} {text} — Rewrite using a specific role\n` +
      `/customrole -name={role\\_name} {description} — Create a private role for yourself\n` +
      `/summary {text} — Summarize text in your active role's style\n\n` +
      `💬 *Chat mode:* Send any message without a command and the bot replies as your active role.`;

    await ctx.reply(helpText, { parse_mode: "Markdown" });
  });
}
