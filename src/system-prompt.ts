import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROMPTS_DIR = resolve(__dirname, "prompts");
export const DEFAULT_SYSTEM_PROMPT_NAME = "chatbot-identity";

/**
 * 从 src/prompts/ 目录读取指定的 md 文件作为系统提示词。
 * 切换风格只需修改这里的文件名。
 */
export function getSystemPrompt(name: string = DEFAULT_SYSTEM_PROMPT_NAME): string {
  return new SystemPromptManager(resolvePromptPath(name)).getPrompt();
}

export function resolvePromptPath(name: string): string {
  return resolve(PROMPTS_DIR, `${name}.md`);
}

export class SystemPromptManager {
  private readonly filePath: string;

  constructor(filePath = resolvePromptPath(DEFAULT_SYSTEM_PROMPT_NAME)) {
    this.filePath = filePath;
  }

  getPrompt(): string {
    return readFileSync(this.filePath, "utf-8").trim();
  }

  updateDynamicGuidance(params: {
    reason: string;
    evidence: string;
    guidance: string;
    timestamp?: Date;
  }): string {
    const prompt = readFileSync(this.filePath, "utf-8");
    const section = formatDynamicSection({
      ...params,
      timestamp: params.timestamp ?? new Date(),
    });
    const nextPrompt = replaceManagedSection(prompt, section);
    writeFileSync(this.filePath, nextPrompt, "utf-8");
    return section;
  }

  getPath(): string {
    return this.filePath;
  }
}

const START_MARKER = "<!-- system-prompt-dynamic-guidance:start -->";
const END_MARKER = "<!-- system-prompt-dynamic-guidance:end -->";

function formatDynamicSection(params: {
  reason: string;
  evidence: string;
  guidance: string;
  timestamp: Date;
}): string {
  return [
    START_MARKER,
    "【动态提示词更新记录】",
    `更新时间: ${params.timestamp.toISOString()}`,
    `谨慎修改理由: ${params.reason.trim()}`,
    `更新依据: ${params.evidence.trim()}`,
    "",
    "后续系统提示指引:",
    params.guidance.trim(),
    END_MARKER,
  ].join("\n");
}

function replaceManagedSection(prompt: string, section: string): string {
  const start = prompt.indexOf(START_MARKER);
  const end = prompt.indexOf(END_MARKER);

  if (start !== -1 && end !== -1 && end > start) {
    return `${prompt.slice(0, start).trimEnd()}\n\n${section}\n${prompt
      .slice(end + END_MARKER.length)
      .trimStart()}`;
  }

  return `${prompt.trimEnd()}\n\n${section}\n`;
}
