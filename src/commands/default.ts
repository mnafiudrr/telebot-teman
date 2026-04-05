import type { Bot } from "grammy";
import type { MyContext } from "../bot";
import { getOrCreateUser, getSystemPrompt } from "./_helpers";
import { generateResponse } from "../ai";
import { addRecentMessage, getRecentMessages } from "../db/redis";
import { db } from "../db/pg";
import { users } from "../db/pg/models/user";
import { eq } from "drizzle-orm";

const MEMORY_REGEX = /(my name is|i like|i hate|my favorite|i am|aku|saya|namaku)\s+(.*)/i;

export function registerDefault(bot: Bot<MyContext>) {
  bot.on("message:text", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const text = ctx.message.text;
    const history = await getRecentMessages(user.id);
    const systemPrompt = await getSystemPrompt(user);

    await ctx.replyWithChatAction("typing");

    // Light memory: capture self-disclosure phrases
    if (MEMORY_REGEX.test(text)) {
      const updated = (user.memory ? user.memory + "\n" : "") + text;
      await db.update(users).set({ memory: updated }).where(eq(users.id, user.id));
    }

    const response = await generateResponse(text, systemPrompt, history);

    await addRecentMessage(user.id, "user", text);
    await addRecentMessage(user.id, "assistant", response);

    await ctx.reply(response);
  });
}
