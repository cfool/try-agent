import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Chat } from "./chat.js";
import { ChatEventBus } from "./chat-events.js";
import { ChatHistoryManager } from "./chat-history-manager.js";
import type { Message, SendMessageOptions, SendMessageResult, StreamChunk } from "./model/providers/types.js";
import type { ToolDefinition } from "./tools/tool-registry.js";
import { ToolRegistry } from "./tools/tool-registry.js";

class CapturingClient {
  messages: Message[] = [];

  async sendMessage(
    messages: Message[],
    _options?: SendMessageOptions
  ): Promise<SendMessageResult> {
    this.messages = messages;
    return { text: "ok" };
  }

  async *streamMessage(
    messages: Message[],
    _options?: SendMessageOptions
  ): AsyncGenerator<StreamChunk, void, unknown> {
    this.messages = messages;
    yield { deltaText: "ok" };
  }

  getActiveModel(): { name: string; alias?: string } {
    return { name: "test" };
  }

  listModels(): Array<{ name: string; alias?: string; active: boolean }> {
    return [{ name: "test", active: true }];
  }

  use(_model: string): void {}
}

test("places runtime info next to the current user turn instead of the prompt prefix", async () => {
  const originalTime = process.env.CHAT_CURRENT_TIME;
  const originalZone = process.env.CHAT_TIME_ZONE;
  process.env.CHAT_CURRENT_TIME = "2023-09-10T23:30:00+08:00";
  process.env.CHAT_TIME_ZONE = "Asia/Shanghai";
  const dir = mkdtempSync(join(tmpdir(), "try-agent-chat-"));

  try {
    const client = new CapturingClient();
    const historyManager = new ChatHistoryManager({ logDir: dir });
    historyManager.appendTurn("历史用户消息", "历史回复", new Date("2023-09-09T12:00:00.000Z"));
    const chat = new Chat(
      client as never,
      "system",
      new ToolRegistry(),
      { events: new ChatEventBus(), historyManager }
    );

    await chat.send("你好");

    assert.doesNotMatch(client.messages[0].parts[0]?.text ?? "", /<runtime-info>/);
    assert.match(client.messages[0].parts[0]?.text ?? "", /聊天记录/);
    const currentUser = lastUserMessage(client.messages);
    assert.match(currentUser?.parts[0]?.text ?? "", /<runtime-info>/);
    assert.match(currentUser?.parts[0]?.text ?? "", /Current local date \(today\): 2023-09-10/);
    assert.match(currentUser?.parts[0]?.text ?? "", /User message:\n你好/);
  } finally {
    restoreEnv("CHAT_CURRENT_TIME", originalTime);
    restoreEnv("CHAT_TIME_ZONE", originalZone);
    rmSync(dir, { recursive: true, force: true });
  }
});

test("formats system turns as System message inside current-turn", async () => {
  const originalTime = process.env.CHAT_CURRENT_TIME;
  const originalZone = process.env.CHAT_TIME_ZONE;
  process.env.CHAT_CURRENT_TIME = "2023-09-10T23:30:00+08:00";
  process.env.CHAT_TIME_ZONE = "Asia/Shanghai";

  try {
    const client = new CapturingClient();
    const chat = new Chat(
      client as never,
      "system",
      new ToolRegistry(),
      { events: new ChatEventBus() }
    );

    await chat.sendSystem("请根据刚才的反馈更新系统提示词");

    const currentTurn = lastUserMessage(client.messages);
    assert.match(currentTurn?.parts[0]?.text ?? "", /<current-turn>/);
    assert.match(
      currentTurn?.parts[0]?.text ?? "",
      /System message:\n请根据刚才的反馈更新系统提示词/
    );
    assert.doesNotMatch(currentTurn?.parts[0]?.text ?? "", /User message:/);
  } finally {
    restoreEnv("CHAT_CURRENT_TIME", originalTime);
    restoreEnv("CHAT_TIME_ZONE", originalZone);
  }
});

function lastUserMessage(messages: Message[]): Message | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i];
  }
  return undefined;
}

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}
