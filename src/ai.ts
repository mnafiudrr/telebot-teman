import Groq from "groq-sdk";
import { GoogleGenAI } from "@google/genai";

const groqApiKey = process.env.GROQ_API_KEY;
const geminiApiKey = process.env.GEMINI_API_KEY;

const groq = new Groq({ apiKey: groqApiKey });
const gemini = new GoogleGenAI({ apiKey: geminiApiKey });

export async function generateResponse(prompt: string, systemPrompt: string, history: { role: string, content: string }[] = []): Promise<string> {
    try {
        if (!groqApiKey) {
            throw new Error("GROQ_API_KEY is not set.");
        }
        const messages = [
            { role: "system", content: systemPrompt },
            ...history,
            { role: "user", content: prompt }
        ] as any[];

        const chatCompletion = await groq.chat.completions.create({
            messages,
            model: process.env.GROQ_MODEL || "qwen/qwen3-32b", // Adjusted based on general Groq model availability, update if using custom proxy
        });

        return chatCompletion.choices[0]?.message?.content || "No response generated.";
    } catch (e: any) {
        console.warn("Groq failed, falling back to Gemini. Error:", e.message);

        if (!geminiApiKey) {
            return "Error: AI providers are not properly configured.";
        }

        let contents = history.map(h => ({
            role: h.role === "assistant" ? "model" : "user",
            parts: [{ text: h.content }]
        }));

        contents.push({
            role: "user",
            parts: [{ text: prompt }]
        });

        const resp = await gemini.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
            contents,
            config: {
                systemInstruction: systemPrompt
            }
        });

        return resp.text || "No response generated.";
    }
}
