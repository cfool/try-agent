import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TaskOutput implements Tool {
  definition: ToolDefinition = {
    name: "task_output",
    description:
      "Retrieve output from a running or completed task (background shell, agent, or remote session).\n\n" +
      "- Takes a task_id parameter identifying the task\n" +
      "- Returns the task output along with status information\n" +
      "- Use block=true (default) to wait for task completion\n" +
      "- Use block=false for non-blocking check of current status\n" +
      "- Task IDs can be found using the /tasks command\n" +
      "- Works with all task types: background shells, async agents, and remote sessions",
    parameters: {
      type: "object",
      properties: {
        task_id: {
          type: "string",
          description: "The task ID to get output from.",
        },
        block: {
          type: "boolean",
          description: "Whether to wait for completion. Defaults to true.",
        },
        timeout: {
          type: "number",
          description: "Max wait time in ms (0–600000). Defaults to 30000.",
        },
      },
      required: ["task_id", "block", "timeout"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    const taskId = params.task_id as string;
    const block = params.block as boolean | undefined;
    return block === false ? `${taskId} (non-blocking)` : taskId;
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement task output retrieval logic
    // Expected steps:
    //   1. Parse and validate params: task_id (required), block (default true), timeout (default 30000, clamp 0–600000)
    //   2. Look up the task/process by task_id
    //   3. If not found, return an error indicating the task does not exist
    //   4. If block is true:
    //      a. Wait for the task to complete (or until timeout is reached)
    //      b. Return the full output and final status
    //   5. If block is false:
    //      a. Return whatever output is available so far and the current status
    //   6. Structure the result as { task_id, status, output, ... }
    //   7. Build displayText with a truncated preview of the output

    throw new Error("TaskOutput.execute is not yet implemented");
  }
}
