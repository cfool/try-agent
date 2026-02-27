import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TaskList implements Tool {
  definition: ToolDefinition = {
    name: "task_list",
    description:
      "List all tasks in the task list.\n\n" +
      "## When to Use This Tool\n\n" +
      "- To see what tasks are available to work on (status: 'pending', no owner, not blocked)\n" +
      "- To check overall progress on the project\n" +
      "- To find tasks that are blocked and need dependencies resolved\n" +
      "- Before assigning tasks to teammates, to see what's available\n" +
      "- After completing a task, to check for newly unblocked work or claim the next available task\n" +
      "- **Prefer working on tasks in ID order** (lowest ID first) when multiple tasks are available\n\n" +
      "## Output\n\n" +
      "Returns a summary of each task:\n" +
      "- **id**: Task identifier (use with TaskGet, TaskUpdate)\n" +
      "- **subject**: Brief description of the task\n" +
      "- **status**: 'pending', 'in_progress', or 'completed'\n" +
      "- **owner**: Agent ID if assigned, empty if available\n" +
      "- **blockedBy**: List of open task IDs that must be resolved first\n\n" +
      "## Teammate Workflow\n\n" +
      "1. After completing your current task, call TaskList to find available work\n" +
      "2. Look for tasks with status 'pending', no owner, and empty blockedBy\n" +
      "3. **Prefer tasks in ID order** (lowest ID first)\n" +
      "4. Claim an available task using TaskUpdate (set `owner` to your name)\n" +
      "5. If blocked, focus on unblocking tasks or notify the team lead",
    parameters: {
      type: "object",
      properties: {},
    },
  };

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement task listing logic
    // Expected steps:
    //   1. Resolve the current team's task list directory (~/.claude/tasks/{team_name}/)
    //   2. Read all task files from the directory
    //   3. Parse each task file into { id, subject, status, owner, blockedBy }
    //   4. Filter out deleted tasks
    //   5. Sort tasks by ID (ascending)
    //   6. Return the task summary list as structured data
    //   7. Build a displayText table showing id, subject, status, owner, blockedBy

    throw new Error("TaskList.execute is not yet implemented");
  }
}
