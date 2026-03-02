import React from "react";
import { Box } from "ink";
import { Message } from "./Message.js";
import { ToolCallBox } from "./ToolCallBox.js";
import type { DisplayMessage } from "../types.js";

interface MessageListProps {
  messages: DisplayMessage[];
}

const MAX_VISIBLE = 50;

export const MessageList: React.FC<MessageListProps> = ({ messages }) => {
  const visible = messages.slice(-MAX_VISIBLE);
  const elements: React.ReactNode[] = [];

  // Build a map from callId -> ToolResultData for ID-based pairing
  const resultByCallId = new Map<string, { index: number; data: import("../types.js").ToolResultData }>();
  for (let j = 0; j < visible.length; j++) {
    const m = visible[j];
    if ((m.type === "tool_result" || m.type === "error") && m.toolResult?.callId) {
      resultByCallId.set(m.toolResult.callId, { index: j, data: m.toolResult });
    }
  }

  // Track which tool_result indices were consumed by ID-based pairing
  const consumedIndices = new Set<number>();

  let i = 0;
  while (i < visible.length) {
    const msg = visible[i];

    // Skip tool_result messages already consumed by ID-based pairing
    if (consumedIndices.has(i)) {
      i += 1;
      continue;
    }

    // Group tool_call + its tool_result into a single ToolCallBox
    if (msg.type === "tool_call" && msg.toolCall) {
      // Try ID-based pairing first
      if (msg.toolCall.callId) {
        const matched = resultByCallId.get(msg.toolCall.callId);
        if (matched) {
          consumedIndices.add(matched.index);
          elements.push(
            <ToolCallBox
              key={msg.id}
              toolCall={msg.toolCall}
              toolResult={matched.data}
            />
          );
          i += 1;
          continue;
        }
      }

      // Fall back to positional pairing for calls without callId
      const next = visible[i + 1];
      if (
        next &&
        (next.type === "tool_result" || next.type === "error") &&
        next.toolResult &&
        !consumedIndices.has(i + 1)
      ) {
        consumedIndices.add(i + 1);
        elements.push(
          <ToolCallBox
            key={msg.id}
            toolCall={msg.toolCall}
            toolResult={next.toolResult}
          />
        );
        i += 2;
        continue;
      }

      // Unpaired tool_call (result hasn't arrived yet)
      elements.push(
        <ToolCallBox key={msg.id} toolCall={msg.toolCall} />
      );
      i += 1;
      continue;
    }

    elements.push(<Message key={msg.id} message={msg} />);
    i += 1;
  }

  return (
    <Box flexDirection="column" flexGrow={1} gap={1}>
      {elements}
    </Box>
  );
};
