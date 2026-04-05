import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser, getSystemPrompt } from "./_helpers";
import { generateResponse } from "../ai";

export function registerSummary(bot: Bot<MyContext>) {
  bot.command("summary", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const text = ctx.match.trim();
    if (!text) return ctx.reply("Please provide text to summarize.");

    const systemPrompt = await getSystemPrompt(user);
    await ctx.replyWithChatAction("typing");
    const response = await generateResponse(
      `Summarize the following text in your own persona style.\n\nText: ${text}`,
      systemPrompt
    );
    await ctx.reply(response);
  });
}
