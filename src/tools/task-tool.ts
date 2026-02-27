import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

/**
 * Available sub-agent types that can be launched.
 */
export type SubAgentType =
  | "Bash"
  | "general-purpose"
  | "statusline-setup"
  | "Explore"
  | "Plan"
  | "claude-code-guide";

/**
 * Permission modes for spawned teammates.
 */
export type AgentPermissionMode =
  | "acceptEdits"
  | "bypassPermissions"
  | "default"
  | "dontAsk"
  | "plan";

/**
 * Model options for agent execution.
 */
export type AgentModel = "sonnet" | "opus" | "haiku";

export class TaskTool implements Tool {
  definition: ToolDefinition = {
    name: "task",
    description:
      "Launch a new agent to handle complex, multi-step tasks autonomously.\n\n" +
      "The Task tool launches specialized agents (subprocesses) that autonomously handle complex tasks. " +
      "Each agent type has specific capabilities and tools available to it.\n\n" +
      "## Available Agent Types\n\n" +
      "- **Bash**: Command execution specialist for running bash commands, git operations, etc.\n" +
      "- **general-purpose**: General-purpose agent with all tools. Use for research, code search, and multi-step tasks.\n" +
      "- **Explore**: Fast agent for exploring codebases — find files by patterns, search keywords, answer codebase questions.\n" +
      "- **Plan**: Software architect agent for designing implementation plans and identifying critical files.\n" +
      "- **claude-code-guide**: Agent for answering questions about Claude Code, Agent SDK, and Claude API.\n" +
      "- **statusline-setup**: Agent to configure the user's status line setting.\n\n" +
      "## Usage Notes\n\n" +
      "- Always include a short description (3-5 words) summarizing what the agent will do\n" +
      "- Launch multiple agents concurrently whenever possible\n" +
      "- Use foreground (default) when you need results before proceeding; use background for independent parallel work\n" +
      "- Agents can be resumed using the `resume` parameter with a previous agent ID\n" +
      "- Set `isolation: \"worktree\"` to run in a temporary git worktree for an isolated repo copy",
    parameters: {
      type: "object",
      properties: {
        description: {
          type: "string",
          description: "A short (3-5 word) description of the task.",
        },
        prompt: {
          type: "string",
          description: "The task for the agent to perform.",
        },
        subagent_type: {
          type: "string",
          description: "The type of specialized agent to use for this task.",
        },
        model: {
          type: "string",
          description:
            "Optional model to use for this agent. If not specified, inherits from parent. " +
            "Prefer haiku for quick, straightforward tasks to minimize cost and latency.",
          enum: ["sonnet", "opus", "haiku"],
        },
        resume: {
          type: "string",
          description:
            "Optional agent ID to resume from. The agent will continue from the previous execution transcript.",
        },
        run_in_background: {
          type: "boolean",
          description:
            "Set to true to run this agent in the background. " +
            "The tool result will include an output_file path.",
        },
        max_turns: {
          type: "number",
          description:
            "Maximum number of agentic turns (API round-trips) before stopping.",
        },
        name: {
          type: "string",
          description: "Name for the spawned agent.",
        },
        team_name: {
          type: "string",
          description: "Team name for spawning. Uses current team context if omitted.",
        },
        mode: {
          type: "string",
          description:
            'Permission mode for spawned teammate (e.g., "plan" to require plan approval).',
          enum: ["acceptEdits", "bypassPermissions", "default", "dontAsk", "plan"],
        },
        isolation: {
          type: "string",
          description:
            'Isolation mode. "worktree" creates a temporary git worktree so the agent works on an isolated copy of the repo.',
          enum: ["worktree"],
        },
      },
      required: ["description", "prompt", "subagent_type"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    const desc = params.description as string;
    const agentType = params.subagent_type as string;
    const bg = params.run_in_background as boolean | undefined;
    const resume = params.resume as string | undefined;

    const parts: string[] = [`[${agentType}]`, desc];
    if (bg) parts.push("(bg)");
    if (resume) parts.push(`(resume: ${resume})`);
    return parts.join(" ");
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement agent launching logic
    // Expected steps:
    //   1. Parse and validate params:
    //      - description, prompt, subagent_type are required
    //      - Validate subagent_type against known agent types
    //      - Validate model enum if provided
    //      - Validate mode enum if provided
    //      - Validate isolation enum if provided
    //      - Validate max_turns > 0 if provided
    //   2. If `resume` is provided:
    //      a. Look up existing agent by ID
    //      b. Restore its execution transcript / context
    //      c. Continue execution with the new prompt appended
    //   3. If starting fresh:
    //      a. Resolve the agent type to its tool set and capabilities
    //      b. If team_name is provided, register the agent as a team member
    //      c. If isolation === "worktree", create a temporary git worktree
    //      d. Spawn the agent subprocess with the resolved configuration
    //   4. If run_in_background:
    //      a. Start the agent in the background
    //      b. Return immediately with { agentId, output_file } for later inspection
    //   5. If foreground (default):
    //      a. Run the agent and wait for completion (up to max_turns if set)
    //      b. Collect the agent's final output
    //   6. Return { agentId, output, status } as structured data
    //   7. Build displayText with a summary of the agent's work

    throw new Error("TaskTool.execute is not yet implemented");
  }
}
