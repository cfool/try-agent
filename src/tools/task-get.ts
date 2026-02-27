import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TaskGet implements Tool {
  definition: ToolDefinition = {
    name: "task_get",
    description:
      "Retrieve a task by its ID from the task list.\n\n" +
      "## When to Use This Tool\n\n" +
      "- When you need the full description and context before starting work on a task\n" +
      "- To understand task dependencies (what it blocks, what blocks it)\n" +
      "- After being assigned a task, to get complete requirements\n\n" +
      "## Output\n\n" +
      "Returns full task details:\n" +
      "- **subject**: Task title\n" +
      "- **description**: Detailed requirements and context\n" +
      "- **status**: 'pending', 'in_progress', or 'completed'\n" +
      "- **blocks**: Tasks waiting on this one to complete\n" +
      "- **blockedBy**: Tasks that must complete before this one can start\n\n" +
      "## Tips\n\n" +
      "- After fetching a task, verify its blockedBy list is empty before beginning work.\n" +
      "- Use TaskList to see all tasks in summary form.",
    parameters: {
      type: "object",
      properties: {
        taskId: {
          type: "string",
          description: "The ID of the task to retrieve.",
        },
      },
      required: ["taskId"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    return `#${params.taskId as string}`;
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement task retrieval logic
    // Expected steps:
    //   1. Resolve the current team's task list directory
    //   2. Read the task file for the given taskId
    //   3. Parse and return full task details:
    //      { id, subject, description, status, owner, activeForm, metadata, blocks, blockedBy }
    //   4. Build a displayText with formatted task details

    throw new Error("TaskGet.execute is not yet implemented");
  }
}
