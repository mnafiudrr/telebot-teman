import Groq from "groq-sdk";
import { logger } from "../utils/logger";
import { filterThinkingBlocks } from "../utils/groq-filter";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function generateWithGroq(
  prompt: string,
  systemPrompt: string,
  history: { role: string; content: string }[]
): Promise<string> {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not set.");

  const messages = [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: prompt },
  ] as any[];

  logger.debug("Calling Groq API", { model: process.env.GROQ_MODEL || "qwen/qwen3-32b" });

  const result = await groq.chat.completions.create({
    messages,
    model: process.env.GROQ_MODEL || "qwen/qwen3-32b",
  });

  const raw = result.choices[0]?.message?.content || "No response generated.";
  return filterThinkingBlocks(raw);
}
