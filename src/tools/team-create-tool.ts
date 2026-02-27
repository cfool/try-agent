import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";

export class TeamCreateTool implements Tool {
  definition: ToolDefinition = {
    name: "team_create",
    description:
      "Create a new agent team for multi-agent collaboration. " +
      "Only one team can be active at a time. " +
      "After creating a team, use spawn_teammate to add members and team_send_message to communicate.",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "A short name for the team (e.g. 'refactor-utils')",
        },
        description: {
          type: "string",
          description: "Optional description of the team's purpose",
        },
      },
      required: ["name"],
    },
  };

  constructor(private teamManager: TeamManager) {}

  displayArgs(params: Record<string, unknown>): string {
    return params.name as string;
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const name = params.name as string;
    const description = params.description as string | undefined;

    try {
      const team = this.teamManager.createTeam(name, description);
      return {
        data: { teamId: team.teamId, name: team.name, description: team.description },
        displayText: `Team "${name}" created (${team.teamId})`,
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
