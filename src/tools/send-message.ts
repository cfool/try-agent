import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

/**
 * Message types supported by SendMessage.
 */
export type SendMessageType =
  | "message"
  | "broadcast"
  | "shutdown_request"
  | "shutdown_response"
  | "plan_approval_response";

export class SendMessage implements Tool {
  definition: ToolDefinition = {
    name: "send_message",
    description:
      "Send messages to agent teammates and handle protocol requests/responses in a team.\n\n" +
      "## Message Types\n\n" +
      '### type: "message" — Send a Direct Message\n' +
      "Send a message to a single specific teammate. You MUST specify the recipient.\n" +
      "- **recipient** (required): The name of the teammate to message\n" +
      "- **content** (required): The message text\n" +
      "- **summary** (required): A 5-10 word summary shown as preview in the UI\n\n" +
      '### type: "broadcast" — Send Message to ALL Teammates (USE SPARINGLY)\n' +
      "Send the same message to everyone on the team at once.\n" +
      "WARNING: Broadcasting is expensive — N teammates = N separate deliveries.\n" +
      "- **content** (required): The message content to broadcast\n" +
      "- **summary** (required): A 5-10 word summary shown as preview in the UI\n\n" +
      '### type: "shutdown_request" — Request a Teammate to Shut Down\n' +
      "Ask a teammate to gracefully shut down.\n" +
      "- **recipient** (required): The teammate to shut down\n" +
      "- **content** (optional): Reason for shutdown\n\n" +
      '### type: "shutdown_response" — Respond to a Shutdown Request\n' +
      "Approve or reject a received shutdown request.\n" +
      "- **request_id** (required): The request ID from the shutdown_request message\n" +
      "- **approve** (required): Whether to approve the shutdown\n" +
      "- **content** (optional): Reason for rejection\n\n" +
      '### type: "plan_approval_response" — Approve or Reject a Teammate\'s Plan\n' +
      "Respond to a plan approval request from a teammate.\n" +
      "- **request_id** (required): The request ID from the plan_approval_request\n" +
      "- **recipient** (required): The teammate whose plan to approve/reject\n" +
      "- **approve** (required): Whether to approve the plan\n" +
      "- **content** (optional): Feedback if rejecting",
    parameters: {
      type: "object",
      properties: {
        type: {
          type: "string",
          description:
            'Message type: "message" for DMs, "broadcast" to all teammates, ' +
            '"shutdown_request" to request shutdown, "shutdown_response" to respond to shutdown, ' +
            '"plan_approval_response" to approve/reject plans.',
          enum: [
            "message",
            "broadcast",
            "shutdown_request",
            "shutdown_response",
            "plan_approval_response",
          ],
        },
        recipient: {
          type: "string",
          description:
            "Agent name of the recipient (required for message, shutdown_request, plan_approval_response).",
        },
        content: {
          type: "string",
          description: "Message text, reason, or feedback.",
        },
        summary: {
          type: "string",
          description:
            "A 5-10 word summary of the message, shown as a preview in the UI " +
            "(required for message, broadcast).",
        },
        request_id: {
          type: "string",
          description:
            "Request ID to respond to (required for shutdown_response, plan_approval_response).",
        },
        approve: {
          type: "boolean",
          description:
            "Whether to approve the request (required for shutdown_response, plan_approval_response).",
        },
      },
      required: ["type"],
    },
  };

  displayArgs(params: Record<string, unknown>): string {
    const type = params.type as SendMessageType;
    const recipient = params.recipient as string | undefined;
    const summary = params.summary as string | undefined;

    switch (type) {
      case "message":
        return `→ ${recipient ?? "?"}${summary ? `: ${summary}` : ""}`;
      case "broadcast":
        return `⇒ all${summary ? `: ${summary}` : ""}`;
      case "shutdown_request":
        return `shutdown → ${recipient ?? "?"}`;
      case "shutdown_response": {
        const approve = params.approve as boolean | undefined;
        return `shutdown ${approve ? "approved" : "rejected"}`;
      }
      case "plan_approval_response": {
        const approve = params.approve as boolean | undefined;
        return `plan ${approve ? "approved" : "rejected"} → ${recipient ?? "?"}`;
      }
      default:
        return JSON.stringify(params);
    }
  }

  async execute(
    _params: Record<string, unknown>
  ): Promise<ToolExecuteResult> {
    // TODO: implement message sending logic
    // Expected steps by type:
    //
    // "message":
    //   1. Validate recipient and content are provided
    //   2. Resolve recipient name to agent ID via team config
    //   3. Deliver message to the target agent's inbox
    //   4. Return delivery confirmation
    //
    // "broadcast":
    //   1. Validate content is provided
    //   2. Read team config to enumerate all teammates
    //   3. Deliver message to each teammate's inbox
    //   4. Return delivery confirmation with recipient count
    //
    // "shutdown_request":
    //   1. Validate recipient is provided
    //   2. Generate a unique request_id
    //   3. Send shutdown_request message to target agent
    //   4. Return request_id for tracking
    //
    // "shutdown_response":
    //   1. Validate request_id and approve are provided
    //   2. If approved: send confirmation to requester and initiate self-termination
    //   3. If rejected: send rejection with optional content/reason to requester
    //
    // "plan_approval_response":
    //   1. Validate request_id, recipient, and approve are provided
    //   2. If approved: notify teammate to exit plan mode
    //   3. If rejected: send feedback (content) to teammate for revision

    throw new Error("SendMessage.execute is not yet implemented");
  }
}
