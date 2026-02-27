import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TeamCreate implements Tool {
  definition: ToolDefinition = {
    name: "team_create",
    description:
      "Create a new team to coordinate multiple agents working on a project.\n\n" +
      "Teams have a 1:1 correspondence with task lists (Team = TaskList).\n\n" +
      "This creates:\n" +
      "- A team config file at `~/.claude/teams/{team-name}/config.json`\n" +
      "- A corresponding task list directory at `~/.claude/tasks/{team-name}/`\n\n" +
      "## When to Use\n\n" +
      "Use this tool proactively whenever:\n" +
      "- The user explicitly asks to use a team, swarm, or group of agents\n" +
      "- The user mentions wanting agents to work together, coordinate, or collaborate\n" +
      "- A task is complex enough that it would benefit from parallel work by multiple agents\n\n" +
      "## Team Workflow\n\n" +
      "1. **Create a team** with TeamCreate\n" +
      "2. **Create tasks** using TaskCreate, TaskList, etc.\n" +
      "3. **Spawn teammates** using the sub_agent tool with `team_name` and `name` parameters\n" +
      "4. **Assign tasks** using TaskUpdate with `owner`\n" +
      "5. **Teammates work** on assigned tasks and mark them completed\n" +
      "6. **Shutdown** the team when done via SendMessage with type: shutdown_request",
    parameters: {
      type: "object",
      properties: {
        team_name: {
          type: "string",
          description: "Name for the new team to create.",
        },
        description: {
          type: "string",
          description: "Team description/purpose.",
        },
        agent_type: {
          type: "string",
          description:
            'Type/role of the team lead (e.g., "researcher", "test-runner"). ' +
            "Used for team file and inter-agent coordination.",
        },
      },
      required: ["team_name"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    const name = params.team_name as string;
    const desc = params.description as string | undefined;
    return desc ? `${name} — ${desc}` : name;
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement team creation logic
    // Expected steps:
    //   1. Validate team_name (no duplicates, valid characters)
    //   2. Create directory ~/.claude/teams/{team_name}/
    //   3. Write config.json with initial metadata (team_name, description, agent_type, members: [])
    //   4. Create task list directory ~/.claude/tasks/{team_name}/
    //   5. Return success with created paths

    throw new Error("TeamCreate.execute is not yet implemented");
  }
}
