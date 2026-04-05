import { generateWithGroq } from "./groq";
import { generateWithGemini } from "./gemini";
import { logger } from "../utils/logger";

/**
 * Generates a response using Groq as the primary provider.
 * Falls back to Gemini if Groq fails.
 */
export async function generateResponse(
  prompt: string,
  systemPrompt: string,
  history: { role: string; content: string }[] = []
): Promise<string> {
  try {
    return await generateWithGroq(prompt, systemPrompt, history);
  } catch (err) {
    logger.warn("Groq failed, falling back to Gemini.", err);
    try {
      return await generateWithGemini(prompt, systemPrompt, history);
    } catch (geminiErr) {
      logger.error("Gemini also failed.", geminiErr);
      return "Sorry, I'm having trouble connecting to the AI. Please try again later.";
    }
  }
}
