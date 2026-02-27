import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";

export class TeamShutdownTool implements Tool {
  definition: ToolDefinition = {
    name: "team_shutdown",
    description:
      "Shut down team members or the entire team. " +
      'Use target "all" to shut down all teammates, or specify a member name to shut down a specific one. ' +
      "Shutting down all members also cleans up the team.",
    parameters: {
      type: "object",
      properties: {
        target: {
          type: "string",
          description:
            '"all" to shut down the entire team, or a teammate\'s name to shut down a specific member',
        },
      },
      required: ["target"],
    },
  };

  constructor(private teamManager: TeamManager) {}

  displayArgs(params: Record<string, unknown>): string {
    return params.target as string;
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const target = params.target as string;

    try {
      if (target === "all") {
        this.teamManager.deleteTeam();
        return {
          data: { shutdown: true, target: "all" },
          displayText: "Team shut down and cleaned up",
        };
      }

      this.teamManager.requestShutdown(target);
      return {
        data: { shutdown: true, target },
        displayText: `Shutdown requested for teammate "${target}"`,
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
