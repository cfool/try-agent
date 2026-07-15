import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { SystemPromptManager } from "../system-prompt.js";
import { UpdateSystemPrompt } from "./update-system-prompt.js";

test("update_system_prompt updates the current managed prompt file", async () => {
  const dir = mkdtempSync(join(tmpdir(), "try-agent-system-prompt-tool-"));
  const currentPromptPath = join(dir, "strict-engineer.md");
  const otherPromptPath = join(dir, "personal-assistant.md");

  try {
    writeFileSync(currentPromptPath, "当前提示词\n", "utf-8");
    writeFileSync(otherPromptPath, "其他提示词\n", "utf-8");
    const tool = new UpdateSystemPrompt(new SystemPromptManager(currentPromptPath));

    assert.equal(tool.definition.name, "update_system_prompt");

    const result = await tool.execute({
      reason: "用户调整了期待",
      evidence: "用户要求后续回答更像当前提示词的角色",
      guidance: "后续回答继续遵守当前提示词，并吸收这条新指导。",
    });

    const prompt = readFileSync(currentPromptPath, "utf-8");
    const otherPrompt = readFileSync(otherPromptPath, "utf-8");
    assert.match(prompt, /【动态提示词更新记录】/);
    assert.match(prompt, /用户调整了期待/);
    assert.match(prompt, /后续回答继续遵守当前提示词/);
    assert.doesNotMatch(otherPrompt, /【动态提示词更新记录】/);
    assert.equal((result.data as { promptPath: string }).promptPath, currentPromptPath);
    assert.match(String(result.displayText), /active for the next model call/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
