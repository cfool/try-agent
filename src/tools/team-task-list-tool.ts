import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";

export class TeamTaskListTool implements Tool {
  definition: ToolDefinition = {
    name: "team_task_list",
    description:
      "List tasks in the team's shared task list. " +
      'Use filter "available" to see tasks that are ready to be claimed (pending, no owner, no unfinished blockers).',
    parameters: {
      type: "object",
      properties: {
        filter: {
          type: "string",
          description:
            '"all" (default) — show all tasks; ' +
            '"available" — only unblocked, unassigned, pending tasks; ' +
            '"mine" — tasks owned by you (requires owner parameter)',
          enum: ["all", "available", "mine"],
        },
        owner: {
          type: "string",
          description: 'Your name, used with filter "mine" to show only your tasks',
        },
      },
    },
  };

  constructor(private teamManager: TeamManager) {}

  displayArgs(params: Record<string, unknown>): string {
    return (params.filter as string) || "all";
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const taskList = this.teamManager.getTaskList();
    if (!taskList) {
      return {
        data: { error: "No active team. Create a team first." },
        displayText: "Error: No active team",
      };
    }

    const filter = (params.filter as string) || "all";
    const owner = params.owner as string | undefined;

    let tasks;
    if (filter === "available") {
      tasks = taskList.listAvailable();
    } else if (filter === "mine" && owner) {
      tasks = taskList.list().filter((t) => t.owner === owner);
    } else {
      tasks = taskList.list();
    }

    return {
      data: { tasks, count: tasks.length },
      displayText: `${tasks.length} task(s) found`,
    };
  }
}
