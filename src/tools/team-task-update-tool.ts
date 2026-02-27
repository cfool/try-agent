import type { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";
import type { TeamManager } from "../team/team-manager.js";
import type { TaskStatus } from "../team/team-types.js";

export class TeamTaskUpdateTool implements Tool {
  definition: ToolDefinition = {
    name: "team_task_update",
    description:
      "Update a task in the team's shared task list. " +
      "Use this to claim tasks (set owner), update status, or modify dependencies.",
    parameters: {
      type: "object",
      properties: {
        task_id: {
          type: "string",
          description: "The ID of the task to update",
        },
        status: {
          type: "string",
          description: 'New status: "pending", "in_progress", or "completed"',
          enum: ["pending", "in_progress", "completed"],
        },
        owner: {
          type: "string",
          description: "Name of the team member to assign this task to",
        },
        subject: {
          type: "string",
          description: "Updated task title",
        },
        description: {
          type: "string",
          description: "Updated task description",
        },
        add_blocks: {
          type: "array",
          description: "Task IDs that this task blocks (cannot start until this completes)",
          items: { type: "string", description: "Task ID" },
        },
        add_blocked_by: {
          type: "array",
          description: "Task IDs that block this task (must complete before this can start)",
          items: { type: "string", description: "Task ID" },
        },
      },
      required: ["task_id"],
    },
  };

  constructor(private teamManager: TeamManager) {}

  displayArgs(params: Record<string, unknown>): string {
    const id = params.task_id as string;
    const status = params.status as string | undefined;
    const owner = params.owner as string | undefined;
    const parts = [`#${id}`];
    if (status) parts.push(`→ ${status}`);
    if (owner) parts.push(`owner: ${owner}`);
    return parts.join(" ");
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const taskList = this.teamManager.getTaskList();
    if (!taskList) {
      return {
        data: { error: "No active team. Create a team first." },
        displayText: "Error: No active team",
      };
    }

    const taskId = params.task_id as string;
    const status = params.status as TaskStatus | undefined;
    const owner = params.owner as string | undefined;
    const subject = params.subject as string | undefined;
    const description = params.description as string | undefined;
    const addBlocks = params.add_blocks as string[] | undefined;
    const addBlockedBy = params.add_blocked_by as string[] | undefined;

    const updated = taskList.update(taskId, {
      status,
      owner,
      subject,
      description,
      addBlocks,
      addBlockedBy,
    });

    if (!updated) {
      return {
        data: { error: `Task "${taskId}" not found` },
        displayText: `Error: Task "${taskId}" not found`,
      };
    }

    return {
      data: updated,
      displayText: `Task #${taskId} updated`,
    };
  }
}
