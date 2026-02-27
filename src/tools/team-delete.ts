import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TeamDelete implements Tool {
  definition: ToolDefinition = {
    name: "team_delete",
    description:
      "Remove team and task directories when the swarm work is complete.\n\n" +
      "This operation:\n" +
      "- Removes the team directory (`~/.claude/teams/{team-name}/`)\n" +
      "- Removes the task directory (`~/.claude/tasks/{team-name}/`)\n" +
      "- Clears team context from the current session\n\n" +
      "**IMPORTANT**: TeamDelete will fail if the team still has active members. " +
      "Gracefully terminate teammates first, then call TeamDelete after all teammates have shut down.\n\n" +
      "Use this when all teammates have finished their work and you want to clean up the team resources. " +
      "The team name is automatically determined from the current session's team context.",
    parameters: {
      type: "object",
      properties: {},
    },
  };

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement team deletion logic
    // Expected steps:
    //   1. Resolve the current team name from session context
    //   2. Read team config to check for active members
    //   3. If active members exist, return an error asking user to shut them down first
    //   4. Remove the team directory (~/.claude/teams/{team_name}/)
    //   5. Remove the task list directory (~/.claude/tasks/{team_name}/)
    //   6. Clear team context from the current session
    //   7. Return success confirmation

    throw new Error("TeamDelete.execute is not yet implemented");
  }
}
