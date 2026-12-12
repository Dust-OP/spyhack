import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createGateway, generateText, type LanguageModel } from "ai";

// Any AI model can do the reading. Each provider appears once its key is set on the server,
// and keys are never stored in the database or sent to the browser.

export type Provider = { id: string; label: string; model: string };
export type Ask = (system: string, prompt: string) => Promise<string>;

const env = process.env;
const TIMEOUT = 100_000;
/** Uses the Claude Code app on this computer. Never offered on the live site. */
const local = () => env.NODE_ENV !== "production" && env.AI_LOCAL === "claude-code";

export function providers(): Provider[] {
  const found: Provider[] = [];
  if (env.AI_GATEWAY_API_KEY) found.push({ id: "gateway", label: "Vercel AI Gateway", model: env.AI_GATEWAY_MODEL || "anthropic/claude-sonnet-5.5" });
  if (env.ANTHROPIC_API_KEY) found.push({ id: "anthropic", label: "Anthropic", model: env.ANTHROPIC_MODEL || "claude-sonnet-5-5" });
  // OpenAI, OpenRouter, Mistral, Gemini, Ollama and others all speak this format.
  if (env.AI_BASE_URL && env.AI_MODEL) found.push({ id: "compatible", label: env.AI_NAME || new URL(env.AI_BASE_URL).hostname, model: env.AI_MODEL });
  if (local()) found.push({ id: "claude-code", label: "Claude Code on this computer", model: env.ANTHROPIC_MODEL || "claude-sonnet-5-5" });
  return found;
}

function modelFor(p: Provider): LanguageModel {
  if (p.id === "gateway") return createGateway({ apiKey: env.AI_GATEWAY_API_KEY })(p.model);
  if (p.id === "anthropic") return createAnthropic({ apiKey: env.ANTHROPIC_API_KEY })(p.model);
  return createOpenAICompatible({ name: "compatible", baseURL: env.AI_BASE_URL!, apiKey: env.AI_API_KEY })(p.model);
}

function askClaudeCode(model: string, system: string, prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = ["-p", "--model", model, "--system-prompt", system, "--tools", "", "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence", "--output-format", "json"];
    const run = spawn("claude", args, { cwd: tmpdir(), timeout: TIMEOUT });
    let out = "";
    run.stdout.on("data", (d) => (out += d));
    run.on("error", reject);
    run.on("close", () => {
      try {
        const reply = JSON.parse(out) as { result?: string; is_error?: boolean };
        if (reply.is_error || !reply.result) throw new Error("no answer");
        resolve(reply.result);
      } catch { reject(new Error("Claude Code gave no answer.")); }
    });
    run.stdin.end(prompt);
  });
}

/** Null when this provider has no key, so the caller falls back to written rules. */
export function askWith(id: string): { provider: Provider; ask: Ask } | null {
  const provider = providers().find((p) => p.id === id);
  if (!provider) return null;
  if (provider.id === "claude-code") return { provider, ask: (system, prompt) => askClaudeCode(provider.model, system, prompt) };
  return { provider, ask: async (system, prompt) => (await generateText({ model: modelFor(provider), instructions: system, prompt, maxOutputTokens: 6000, maxRetries: 1, abortSignal: AbortSignal.timeout(TIMEOUT) })).text };
}
