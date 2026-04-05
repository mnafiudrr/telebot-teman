import * as dotenv from "dotenv";
dotenv.config();

import { Bot, Context } from "grammy";
import { db } from "./db/pg";

export interface MyContext extends Context {
  db: typeof db;
}

const botToken = process.env.BOT_TOKEN;
if (!botToken) {
  console.warn("WARNING: BOT_TOKEN is not set in environment variables.");
}

export const bot = new Bot<MyContext>(botToken || "dummy_token_for_setup");

bot.use(async (ctx, next) => {
  ctx.db = db;
  await next();
});
