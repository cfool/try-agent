import type { SystemPromptManager } from "../system-prompt.js";
import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class UpdateSystemPrompt implements Tool {
  definition: ToolDefinition = {
    name: "update_system_prompt",
    description:
      "Carefully update the dynamic guidance section of the currently active system prompt file. " +
      "Use sparingly, only after meaningful new evidence shows the prompt should adapt. " +
      "Do not rewrite the prompt's core identity, time boundary, safety constraints, or output style.",
    parameters: {
      type: "object",
      properties: {
        reason: {
          type: "string",
          description: "Why this prompt update is necessary now. Be specific and cautious.",
        },
        evidence: {
          type: "string",
          description: "Concrete chat evidence that justifies the prompt adjustment.",
        },
        guidance: {
          type: "string",
          description:
            "New dynamic guidance for future replies. Keep it concise and consistent with the fixed system prompt.",
        },
      },
      required: ["reason", "evidence", "guidance"],
    },
  };

  constructor(private readonly promptManager: SystemPromptManager) {}

  displayArgs(params: Record<string, unknown>): string {
    return String(params.reason ?? "").slice(0, 80);
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const reason = requiredString(params.reason, "reason");
    const evidence = requiredString(params.evidence, "evidence");
    const guidance = requiredString(params.guidance, "guidance");

    const section = this.promptManager.updateDynamicGuidance({
      reason,
      evidence,
      guidance,
    });

    return {
      data: {
        promptPath: this.promptManager.getPath(),
        updatedSection: section,
      },
      displayText: "Updated system prompt dynamic guidance; changes are active for the next model call.",
    };
  }
}

function requiredString(value: unknown, name: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new Error(`${name} is required`);
  return text;
}
