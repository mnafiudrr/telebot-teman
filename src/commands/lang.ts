import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser } from "./_helpers";
import { db } from "../db/pg";
import { users } from "../db/pg/models/user";
import { eq } from "drizzle-orm";
import { normalizeLangCode } from "../utils/validators";

export function registerLang(bot: Bot<MyContext>) {
  bot.command("lang", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const input = ctx.match.trim();
    if (!input) return ctx.reply("Usage: /lang {ISO 639-1 code}\nExample: /lang EN");

    const langCode = normalizeLangCode(input);
    if (!langCode) {
      return ctx.reply("❌ Invalid language code. Use ISO 639-1 format (2 letters), e.g. EN, ID, JA, KO.");
    }

    await db.update(users).set({ language_code: langCode }).where(eq(users.id, user.id));
    await ctx.reply(`✅ Language updated to *${langCode}*\nAll future responses will be in this language.`, {
      parse_mode: "Markdown",
    });
  });
}
