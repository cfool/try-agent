import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { DEFAULT_SYSTEM_PROMPT_NAME, SystemPromptManager } from "./system-prompt.js";

test("defaults to the chatbot identity prompt", () => {
  assert.equal(DEFAULT_SYSTEM_PROMPT_NAME, "chatbot-identity");
});

test("updates system prompt dynamic guidance in a managed section", () => {
  const dir = mkdtempSync(join(tmpdir(), "try-agent-prompt-"));
  const filePath = join(dir, "strict-engineer.md");

  try {
    writeFileSync(filePath, "固定人设\n", "utf-8");
    const manager = new SystemPromptManager(filePath);

    manager.updateDynamicGuidance({
      reason: "用户偏好变化",
      evidence: "用户要求回答更直接",
      guidance: "后续回答可以更主动贴合最新互动。",
      timestamp: new Date("2026-07-15T10:00:00.000Z"),
    });

    manager.updateDynamicGuidance({
      reason: "协作方式继续调整",
      evidence: "用户强调先给结论再展开",
      guidance: "后续回答可以更主动贴合最新互动。",
      timestamp: new Date("2026-07-15T11:00:00.000Z"),
    });

    const prompt = readFileSync(filePath, "utf-8");
    assert.match(prompt, /固定人设/);
    assert.match(prompt, /协作方式继续调整/);
    assert.match(prompt, /后续回答可以更主动贴合最新互动。/);
    assert.doesNotMatch(prompt, /用户偏好变化/);
    assert.equal(prompt.match(/【动态提示词更新记录】/g)?.length, 1);
    assert.equal(manager.getPrompt(), prompt.trim());
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
