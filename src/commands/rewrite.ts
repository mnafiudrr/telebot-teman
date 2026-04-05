import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser, getSystemPrompt } from "./_helpers";
import { generateResponse } from "../ai";
import { findAccessibleRole } from "../utils/validators";

export function registerRewrite(bot: Bot<MyContext>) {
  bot.command("rewrite", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    let text = ctx.match.trim();
    let roleName = "";

    const roleMatch = text.match(/^-role=([^\s]+)\s+(.*)/i);
    if (roleMatch) {
      roleName = roleMatch[1]!.replace(/['"]/g, "");
      text = roleMatch[2]!;
    } else {
      const strictMatch = text.match(/^-role\s+([^\s]+)\s+(.*)/i);
      if (strictMatch) {
        roleName = strictMatch[1]!;
        text = strictMatch[2]!;
      }
    }

    if (!text) return ctx.reply("Please provide text to rewrite.");

    let targetRole = null;
    if (roleName) {
      targetRole = await findAccessibleRole(roleName, user.id);
      if (!targetRole) return ctx.reply(`❌ Role '${roleName}' not found.`);
    }

    const systemPrompt = await getSystemPrompt(user, targetRole);
    await ctx.replyWithChatAction("typing");
    const response = await generateResponse(
      `Please rewrite the following text according to your persona.\n\nText: ${text}`,
      systemPrompt
    );
    await ctx.reply(response);
  });
}
