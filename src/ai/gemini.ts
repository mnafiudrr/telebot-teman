import { GoogleGenAI } from "@google/genai";
import { logger } from "../utils/logger";

const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateWithGemini(
  prompt: string,
  systemPrompt: string,
  history: { role: string; content: string }[]
): Promise<string> {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set.");

  const contents = [
    ...history.map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.content }],
    })),
    { role: "user", parts: [{ text: prompt }] },
  ];

  logger.debug("Calling Gemini API", { model: process.env.GEMINI_MODEL || "gemini-2.5-flash" });

  const resp = await gemini.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    contents,
    config: { systemInstruction: systemPrompt },
  });

  return resp.text || "No response generated.";
}
