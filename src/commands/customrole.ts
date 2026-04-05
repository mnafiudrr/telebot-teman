import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser } from "./_helpers";
import { db } from "../db/pg";
import { roles } from "../db/pg/models/role";

export function registerCustomRole(bot: Bot<MyContext>) {
  bot.command("customrole", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const pattern = ctx.match;
    const nameMatch =
      pattern.match(/^-name=([^\s]+)\s+(.*)/i) ||
      pattern.match(/^-name\s+([^\s]+)\s+(.*)/i);

    if (!nameMatch) {
      return ctx.reply("Format: /customrole -name={role\\_name} {description}", { parse_mode: "Markdown" });
    }

    const newRoleName = nameMatch[1]!.replace(/['"]/g, "");
    const newDesc = nameMatch[2]!.trim();

    if (!newRoleName || !newDesc) {
      return ctx.reply("Please provide both a name and a description.");
    }

    await db.insert(roles).values({
      name: newRoleName,
      description: newDesc,
      language_code: "ID",
      owner_id: user.id,
    }).onConflictDoNothing();

    await ctx.reply(
      `✅ Custom role *${newRoleName}* created! Switch to it with /role ${newRoleName}`,
      { parse_mode: "Markdown" }
    );
  });
}
