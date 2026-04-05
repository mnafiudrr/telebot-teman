import { createClient } from "redis";
import { logger } from "../../utils/logger";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = createClient({ url: redisUrl });
redis.on("error", (err) => logger.error("Redis Client Error", err));

export const connectRedis = async () => {
  if (!redis.isOpen) {
    await redis.connect();
    logger.info("Connected to Redis");
  }
};

/** Saves a message to recent history. Keeps last 20 messages, expires after 24h. */
export const addRecentMessage = async (
  userId: number,
  role: "user" | "assistant",
  content: string
) => {
  const key = `user_history:${userId}`;
  await redis.rPush(key, JSON.stringify({ role, content }));
  await redis.lTrim(key, -20, -1);
  await redis.expire(key, 60 * 60 * 24);
};

export const getRecentMessages = async (
  userId: number
): Promise<{ role: string; content: string }[]> => {
  const list = await redis.lRange(`user_history:${userId}`, 0, -1);
  return list.map((item) => JSON.parse(item));
};

export const clearRecentMessages = async (userId: number) => {
  await redis.del(`user_history:${userId}`);
};
