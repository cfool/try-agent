import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";
import { ToolRegistry } from "./tool-registry.js";
import { TeamTaskCreateTool } from "./team-task-create-tool.js";
import { TeamTaskListTool } from "./team-task-list-tool.js";
import { TeamTaskUpdateTool } from "./team-task-update-tool.js";
import { TeamSendMessageTool } from "./team-send-message-tool.js";

/**
 * SpawnTeammateTool — 派生一个持久运行的 teammate。
 *
 * 构建受限 ToolRegistry：
 * - 从 parentRegistry 复制基础工具（read_file, write_file 等），排除 team_create, spawn_teammate, team_shutdown, sub_agent
 * - 注册团队协作工具（task_create, task_list, task_update, send_message），其中 send_message 绑定 senderName
 */
export class SpawnTeammateTool implements Tool {
  definition: ToolDefinition = {
    name: "spawn_teammate",
    description:
      "Spawn a new persistent teammate agent in the current team. " +
      "The teammate runs in its own chat loop and can receive messages via team_send_message. " +
      "It has access to file tools and team coordination tools, but cannot create teams or spawn other teammates.",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Unique name for the teammate (e.g. 'dev', 'tester', 'researcher')",
        },
        system_prompt: {
          type: "string",
          description:
            "System prompt that defines the teammate's role and capabilities. " +
            "Include instructions about using team_send_message to communicate results back to the leader.",
        },
        model: {
          type: "string",
          description: "Optional model override for this teammate",
        },
        tools: {
          type: "array",
          description:
            "Optional whitelist of base tool names (e.g. ['read_file', 'write_file']). " +
            "If not provided, all base tools are available.",
          items: { type: "string", description: "Tool name" },
        },
      },
      required: ["name", "system_prompt"],
    },
  };

  constructor(
    private teamManager: TeamManager,
    private parentRegistry: ToolRegistry
  ) {}

  displayArgs(params: Record<string, unknown>): string {
    return params.name as string;
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const name = params.name as string;
    const systemPrompt = params.system_prompt as string;
    const model = params.model as string | undefined;
    const toolWhitelist = params.tools as string[] | undefined;

    // Leader-only 工具和 sub_agent 不给 teammate
    const excludedTools = new Set([
      "team_create",
      "spawn_teammate",
      "team_shutdown",
      "sub_agent",
    ]);

    const teamManager = this.teamManager;
    const parentRegistry = this.parentRegistry;

    // 工厂函数：为 teammate 创建包含基础工具 + 团队工具的 ToolRegistry
    const teamToolFactory = (senderName: string): ToolRegistry => {
      const registry = new ToolRegistry();

      // 复制基础工具（排除 leader-only 和已有的 team_ 前缀工具）
      for (const toolDef of parentRegistry.list()) {
        if (excludedTools.has(toolDef.name)) continue;
        if (toolDef.name.startsWith("team_")) continue;

        if (toolWhitelist && !toolWhitelist.includes(toolDef.name)) continue;

        const tool = parentRegistry.get(toolDef.name);
        if (tool) {
          registry.register(tool);
        }
      }

      // 注册团队协作工具（绑定 senderName）
      registry.register(new TeamTaskCreateTool(teamManager));
      registry.register(new TeamTaskListTool(teamManager));
      registry.register(new TeamTaskUpdateTool(teamManager));
      registry.register(new TeamSendMessageTool(teamManager, senderName));

      return registry;
    };

    try {
      // 增强 system prompt，添加团队协作指引
      const enhancedPrompt =
        systemPrompt +
        "\n\n" +
        `[Team Context] You are teammate "${name}" in a multi-agent team. ` +
        `Use team_send_message to communicate with the leader or other teammates. ` +
        `Use team_task_list to check available tasks, team_task_update to claim and complete tasks. ` +
        `When you finish a task, update its status to "completed" and notify the leader.`;

      const member = teamManager.spawnTeammate(name, enhancedPrompt, teamToolFactory, {
        model,
        tools: toolWhitelist,
      });

      return {
        data: {
          name: member.name,
          role: member.role,
          status: member.status,
        },
        displayText: `Teammate "${name}" spawned successfully`,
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
