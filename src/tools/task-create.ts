import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class TaskCreate implements Tool {
  definition: ToolDefinition = {
    name: "task_create",
    description:
      "Create a structured task for the current coding session.\n\n" +
      "## When to Use This Tool\n\n" +
      "Use this tool proactively in these scenarios:\n" +
      "- Complex multi-step tasks requiring 3 or more distinct steps\n" +
      "- Non-trivial tasks that require careful planning or multiple operations\n" +
      "- Plan mode — create a task list to track the work\n" +
      "- User explicitly requests a todo list\n" +
      "- User provides multiple tasks (numbered or comma-separated)\n" +
      "- After receiving new instructions — capture requirements as tasks\n\n" +
      "## When NOT to Use This Tool\n\n" +
      "- Single, straightforward task\n" +
      "- Trivial task with fewer than 3 steps\n" +
      "- Purely conversational or informational request\n\n" +
      "## Task Fields\n\n" +
      '- **subject**: Brief, actionable title in imperative form (e.g., "Fix authentication bug")\n' +
      "- **description**: Detailed description including context and acceptance criteria\n" +
      '- **activeForm**: Present continuous form shown in spinner when in_progress (e.g., "Fixing authentication bug")\n\n' +
      "**IMPORTANT**: Always provide activeForm when creating tasks. " +
      'Subject should be imperative ("Run tests"), activeForm should be present continuous ("Running tests"). ' +
      "All tasks are created with status `pending`.\n\n" +
      "## Tips\n\n" +
      "- Create tasks with clear, specific subjects that describe the outcome\n" +
      "- Include enough detail in the description for another agent to understand and complete the task\n" +
      "- After creating tasks, use TaskUpdate to set up dependencies if needed\n" +
      "- New tasks are created with status 'pending' and no owner\n" +
      "- Check TaskList first to avoid creating duplicate tasks",
    parameters: {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description:
            'A brief, actionable title in imperative form (e.g., "Fix authentication bug in login flow").',
        },
        description: {
          type: "string",
          description:
            "A detailed description of what needs to be done, including context and acceptance criteria.",
        },
        activeForm: {
          type: "string",
          description:
            "Present continuous form shown in spinner when in_progress " +
            '(e.g., "Fixing authentication bug").',
        },
        metadata: {
          type: "object",
          description: "Arbitrary metadata to attach to the task.",
        },
      },
      required: ["subject", "description"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    return params.subject as string;
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement task creation logic
    // Expected steps:
    //   1. Resolve the current team's task list directory (~/.claude/tasks/{team_name}/)
    //   2. Generate a unique incremental task ID
    //   3. Build the task object:
    //      { id, subject, description, activeForm, status: "pending", owner: null,
    //        metadata, blocks: [], blockedBy: [], createdAt }
    //   4. Write the task file to disk
    //   5. Return the created task as structured data and a displayText confirmation

    throw new Error("TaskCreate.execute is not yet implemented");
  }
}
