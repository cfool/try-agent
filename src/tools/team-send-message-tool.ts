import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";

/**
 * TeamSendMessageTool — 发送消息给 leader 或其他 teammate。
 *
 * 通过构造函数注入 senderName 来确定消息发送者：
 * - Leader 的 senderName 为 "leader"
 * - Teammate 的 senderName 为其名称
 */
export class TeamSendMessageTool implements Tool {
  definition: ToolDefinition;

  constructor(
    private teamManager: TeamManager,
    private senderName: string
  ) {
    this.definition = {
      name: "team_send_message",
      description:
        "Send a message to a team member. " +
        'Use recipient "leader" to message the team leader, or a teammate\'s name to message them directly. ' +
        'Use type "broadcast" to send to all team members.',
      parameters: {
        type: "object",
        properties: {
          recipient: {
            type: "string",
            description:
              'Name of the recipient: "leader" for the team leader, or a teammate\'s name. ' +
              'Ignored when type is "broadcast".',
          },
          content: {
            type: "string",
            description: "The message content to send",
          },
          type: {
            type: "string",
            description: '"message" (default) for direct message, "broadcast" for all members',
            enum: ["message", "broadcast"],
          },
        },
        required: ["content"],
      },
    };
  }

  displayArgs(params: Record<string, unknown>): string {
    const to = params.recipient as string | undefined;
    const type = params.type as string | undefined;
    const content = params.content as string;
    const truncated = content.length > 40 ? content.slice(0, 40) + "..." : content;

    if (type === "broadcast") {
      return `[broadcast] ${truncated}`;
    }
    return `→ ${to || "leader"}: ${truncated}`;
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const recipient = (params.recipient as string) || "leader";
    const content = params.content as string;
    const type = (params.type as "message" | "broadcast") || "message";

    try {
      this.teamManager.routeMessage(this.senderName, recipient, content, type);

      if (type === "broadcast") {
        return {
          data: { sent: true, type: "broadcast", from: this.senderName },
          displayText: `Broadcast sent from ${this.senderName}`,
        };
      }

      return {
        data: { sent: true, from: this.senderName, to: recipient },
        displayText: `Message sent: ${this.senderName} → ${recipient}`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        data: { error: message },
        displayText: `Error: ${message}`,
      };
    }
  }
}
