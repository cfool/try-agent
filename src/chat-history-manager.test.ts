import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ChatHistoryManager } from "./chat-history-manager.js";

function withManager(run: (manager: ChatHistoryManager) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "try-agent-history-"));
  try {
    run(new ChatHistoryManager({ logDir: dir }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("appends a new conversation turn into the daily log", () => {
  withManager((manager) => {
    manager.appendTurn("你好", "你好，我在。", new Date("2026-07-15T01:02:03.000Z"));

    const entries = manager.list({ date: "2026-07-15" });
    assert.equal(entries.length, 2);
    assert.equal(entries[0].role, "user");
    assert.equal(entries[0].text, "你好");
    assert.equal(entries[1].role, "assistant");
    assert.equal(entries[1].text, "你好，我在。");
  });
});

test("searches history by keyword and optional date", () => {
  withManager((manager) => {
    manager.appendTurn("帮我查 TypeScript", "可以，从类型系统开始。", new Date("2026-07-15T01:00:00.000Z"));
    manager.appendTurn("今天聊咖啡", "拿铁更温和。", new Date("2026-07-16T01:00:00.000Z"));

    assert.deepEqual(
      manager.search("typescript").map((entry) => entry.text),
      ["帮我查 TypeScript"]
    );

    assert.deepEqual(
      manager.search("咖啡", { date: "2026-07-15" }).map((entry) => entry.text),
      []
    );
  });
});

test("loads recent text messages in chronological order", () => {
  withManager((manager) => {
    manager.appendTurn("第一轮", "回复一", new Date("2026-07-15T01:00:00.000Z"));
    manager.appendTurn("第二轮", "回复二", new Date("2026-07-16T01:00:00.000Z"));

    assert.deepEqual(
      manager.loadRecent(3).map((entry) => entry.text),
      ["回复一", "第二轮", "回复二"]
    );
  });
});

test("formats model context with explicit historical timestamps", () => {
  withManager((manager) => {
    manager.appendTurn("2023 年的安排是什么？", "那次安排在周五。", new Date("2023-05-01T08:30:00.000Z"));

    const context = manager.formatForModelContext({ limit: 2 });
    assert.match(context, /以下是最近 1 个有聊天记录的日期/);
    assert.match(context, /2023-05-01T08:30:00\.000Z/);
    assert.match(context, /用户: 2023 年的安排是什么？/);
    assert.match(context, /机器人: 那次安排在周五。/);
    assert.match(context, /这些记录不是当前刚发生的对话/);
  });
});

test("formats the latest ten dates that have history records", () => {
  withManager((manager) => {
    for (let day = 1; day <= 11; day++) {
      const date = `2026-06-${String(day).padStart(2, "0")}`;
      manager.appendTurn(`第 ${day} 个有记录日期`, `回复 ${day}`, new Date(`${date}T12:00:00.000Z`));
    }

    const context = manager.formatForModelContext({
      days: 10,
      now: new Date("2026-07-15T10:00:00.000Z"),
      timeZone: "Asia/Shanghai",
    });

    assert.match(context, /最近 10 个有聊天记录的日期/);
    assert.match(context, /当前对话时间: 2026-07-15T10:00:00\.000Z/);
    assert.match(context, /当前对话时区: Asia\/Shanghai/);
    assert.match(context, /当前本地时间: 2026-07-15 18:00:00/);
    assert.match(context, /今天日期: 2026-07-15/);
    assert.match(context, /不要把最后一条历史记录的日期当作今天/);
    assert.match(context, /## 2026-06-02/);
    assert.match(context, /## 2026-06-11/);
    assert.match(context, /第 11 个有记录日期/);
    assert.doesNotMatch(context, /## 2026-06-01/);
    assert.doesNotMatch(context, /第 1 个有记录日期/);
  });
});
