import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TaskStop implements Tool {
  definition: ToolDefinition = {
    name: "task_stop",
    description:
      "Stop a running background task by its ID.\n\n" +
      "- Takes a task_id parameter identifying the task to stop\n" +
      "- Returns a success or failure status\n" +
      "- Use this tool when you need to terminate a long-running task",
    parameters: {
      type: "object",
      properties: {
        task_id: {
          type: "string",
          description: "The ID of the background task to stop.",
        },
        shell_id: {
          type: "string",
          description: "Deprecated: use task_id instead.",
        },
      },
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    const id = (params.task_id ?? params.shell_id) as string | undefined;
    return id ? `stop ${id}` : "stop";
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement task stop logic
    // Expected steps:
    //   1. Resolve task_id (fall back to deprecated shell_id if task_id is not provided)
    //   2. Look up the running task/process by ID
    //   3. If not found, return an error indicating the task does not exist or is not running
    //   4. Send termination signal to the task process
    //   5. Wait for graceful shutdown (with timeout)
    //   6. Return success/failure status

    throw new Error("TaskStop.execute is not yet implemented");
  }
}
