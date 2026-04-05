import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = createClient({
  url: redisUrl,
});

redis.on("error", (err) => console.log("Redis Client Error", err));

export const connectRedis = async () => {
  if (!redis.isOpen) {
    await redis.connect();
    console.log("Connected to Redis");
  }
};

/**
 * Saves a message to a user's recent history.
 * Retains only the last N messages (e.g., 20).
 */
export const addRecentMessage = async (userId: number, role: 'user' | 'assistant', content: string) => {
  const key = `user_history:${userId}`;
  const message = JSON.stringify({ role, content });
  
  await redis.rPush(key, message);
  // Keep only the last 20 messages to prevent context overflow
  await redis.lTrim(key, -20, -1);
  // Expire the history after 24 hours of inactivity
  await redis.expire(key, 60 * 60 * 24);
};

export const getRecentMessages = async (userId: number): Promise<{role: string, content: string}[]> => {
  const key = `user_history:${userId}`;
  const list = await redis.lRange(key, 0, -1);
  return list.map(item => JSON.parse(item));
};

export const clearRecentMessages = async (userId: number) => {
  const key = `user_history:${userId}`;
  await redis.del(key);
};
