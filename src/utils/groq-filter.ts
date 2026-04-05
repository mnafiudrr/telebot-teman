/**
 * Strips <think>...</think> blocks from Groq reasoning model responses.
 * Some models (e.g. qwen3) emit chain-of-thought wrapped in these tags.
 */
export function filterThinkingBlocks(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "") // remove <think>...</think>
    .trimStart(); // remove any leading whitespace/newlines left behind
}
