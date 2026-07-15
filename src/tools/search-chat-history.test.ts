import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ChatHistoryManager } from "../chat-history-manager.js";
import { SearchChatHistory } from "./search-chat-history.js";

test("search_chat_history returns timestamped matches", async () => {
  const dir = mkdtempSync(join(tmpdir(), "try-agent-history-tool-"));
  try {
    const manager = new ChatHistoryManager({ logDir: dir });
    manager.appendTurn("聊 TypeScript", "可以聊类型推断。", new Date("2026-07-15T01:00:00.000Z"));
    manager.appendTurn("聊咖啡", "拿铁不错。", new Date("2026-07-16T01:00:00.000Z"));

    const result = await new SearchChatHistory(manager).execute({
      keyword: "typescript",
    });

    assert.deepEqual(result.data, {
      keyword: "typescript",
      count: 1,
      entries: [
        {
          timestamp: "2026-07-15T01:00:00.000Z",
          role: "user",
          text: "聊 TypeScript",
        },
      ],
    });
    assert.equal(result.displayText, "Found 1 chat history entries");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("search_chat_history returns date entries when keyword is a date expression", async () => {
  const dir = mkdtempSync(join(tmpdir(), "try-agent-history-tool-"));
  try {
    const manager = new ChatHistoryManager({ logDir: dir });
    manager.appendTurn("凌晨继续聊天", "早点休息。", new Date("2023-09-01T01:00:00.000Z"));

    const result = await new SearchChatHistory(manager).execute({
      keyword: "2023年9月1日",
      date: "2023-09-01",
      limit: 20,
    });

    assert.equal((result.data as { count: number }).count, 2);
    assert.match(JSON.stringify(result.data), /凌晨继续聊天/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("search_chat_history supports month date filters", async () => {
  const dir = mkdtempSync(join(tmpdir(), "try-agent-history-tool-"));
  try {
    const manager = new ChatHistoryManager({ logDir: dir });
    manager.appendTurn("八月内容", "旧月份", new Date("2023-08-31T01:00:00.000Z"));
    manager.appendTurn("九月内容", "项目九月聊天", new Date("2023-09-02T01:00:00.000Z"));

    const result = await new SearchChatHistory(manager).execute({
      keyword: "项目",
      date: "2023-09",
      limit: 20,
    });

    assert.equal((result.data as { count: number }).count, 1);
    assert.match(JSON.stringify(result.data), /项目九月聊天/);
    assert.doesNotMatch(JSON.stringify(result.data), /旧月份/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
