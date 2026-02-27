import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

/**
 * Valid task statuses.
 */
export type TaskStatus = "pending" | "in_progress" | "completed" | "deleted";

export class TaskUpdate implements Tool {
  definition: ToolDefinition = {
    name: "task_update",
    description:
      "Update a task in the task list.\n\n" +
      "## When to Use This Tool\n\n" +
      "**Mark tasks as resolved:**\n" +
      "- When you have completed the work described in a task\n" +
      "- When a task is no longer needed or has been superseded\n" +
      "- IMPORTANT: Always mark your assigned tasks as resolved when you finish them\n" +
      "- After resolving, call TaskList to find your next task\n" +
      "- ONLY mark a task as completed when you have FULLY accomplished it\n\n" +
      "**Delete tasks:**\n" +
      "- When a task is no longer relevant or was created in error\n" +
      "- Setting status to `deleted` permanently removes the task\n\n" +
      "**Update task details:**\n" +
      "- When requirements change or become clearer\n" +
      "- When establishing dependencies between tasks\n\n" +
      "## Fields You Can Update\n\n" +
      "- **status**: pending → in_progress → completed (or deleted)\n" +
      "- **subject**: Change the task title\n" +
      "- **description**: Change the task description\n" +
      "- **activeForm**: Present continuous form shown in spinner when in_progress\n" +
      "- **owner**: Change the task owner (agent name)\n" +
      "- **metadata**: Merge metadata keys into the task (set a key to null to delete it)\n" +
      "- **addBlocks**: Mark tasks that cannot start until this one completes\n" +
      "- **addBlockedBy**: Mark tasks that must complete before this one can start",
    parameters: {
      type: "object",
      properties: {
        taskId: {
          type: "string",
          description: "The ID of the task to update.",
        },
        subject: {
          type: "string",
          description: 'New subject for the task (imperative form, e.g., "Run tests").',
        },
        description: {
          type: "string",
          description: "New description for the task.",
        },
        activeForm: {
          type: "string",
          description:
            "Present continuous form shown in spinner when in_progress " +
            '(e.g., "Running tests").',
        },
        status: {
          type: "string",
          description:
            "New status for the task. " +
            "Progresses: pending → in_progress → completed. Use 'deleted' to permanently remove.",
          enum: ["pending", "in_progress", "completed", "deleted"],
        },
        addBlocks: {
          type: "array",
          description: "Task IDs that this task blocks (cannot start until this one completes).",
          items: { type: "string", description: "A task ID." },
        },
        addBlockedBy: {
          type: "array",
          description: "Task IDs that block this task (must complete before this one can start).",
          items: { type: "string", description: "A task ID." },
        },
        owner: {
          type: "string",
          description: "New owner for the task (agent name).",
        },
        metadata: {
          type: "object",
          description:
            "Metadata keys to merge into the task. Set a key to null to delete it.",
        },
      },
      required: ["taskId"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    const taskId = params.taskId as string;
    const status = params.status as string | undefined;
    const owner = params.owner as string | undefined;
    const subject = params.subject as string | undefined;

    const parts: string[] = [`#${taskId}`];
    if (status) parts.push(`→ ${status}`);
    if (owner) parts.push(`owner: ${owner}`);
    if (subject) parts.push(`"${subject}"`);
    return parts.join(" ");
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement task update logic
    // Expected steps:
    //   1. Resolve the current team's task list directory
    //   2. Read the task file for the given taskId
    //   3. Validate the update:
    //      - Status transitions: pending → in_progress → completed (or any → deleted)
    //      - taskId must exist
    //   4. Apply field updates:
    //      - Overwrite subject, description, activeForm, status, owner if provided
    //      - Merge metadata keys (delete keys set to null)
    //      - Append addBlocks / addBlockedBy to existing dependency lists
    //   5. If status is "deleted", remove the task file
    //   6. Otherwise, write updated task back to disk
    //   7. Return the updated task as structured data and a displayText summary

    throw new Error("TaskUpdate.execute is not yet implemented");
  }
}
