import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";

export class TeamTaskCreateTool implements Tool {
  definition: ToolDefinition = {
    name: "team_task_create",
    description:
      "Create a new task in the team's shared task list. " +
      "Tasks can have dependencies (blockedBy) and can be assigned to team members.",
    parameters: {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description: "Brief title for the task",
        },
        description: {
          type: "string",
          description: "Detailed description of what needs to be done",
        },
        owner: {
          type: "string",
          description: "Name of the team member to assign this task to (optional)",
        },
        blocked_by: {
          type: "array",
          description: "IDs of tasks that must complete before this one can start",
          items: { type: "string", description: "Task ID" },
        },
      },
      required: ["subject"],
    },
  };

  constructor(private teamManager: TeamManager) {}

  displayArgs(params: Record<string, unknown>): string {
    const subject = params.subject as string;
    return subject.length > 60 ? subject.slice(0, 60) + "..." : subject;
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const taskList = this.teamManager.getTaskList();
    if (!taskList) {
      return {
        data: { error: "No active team. Create a team first." },
        displayText: "Error: No active team",
      };
    }

    const subject = params.subject as string;
    const description = params.description as string | undefined;
    const owner = params.owner as string | undefined;
    const blockedBy = params.blocked_by as string[] | undefined;

    const task = taskList.create({ subject, description, owner, blockedBy });

    return {
      data: task,
      displayText: `Task #${task.id} created: ${subject}`,
    };
  }
}
