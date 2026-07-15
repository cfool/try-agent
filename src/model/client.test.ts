import assert from "node:assert/strict";
import test from "node:test";

test("registers DeepSeek V4 models with flash as the default", async () => {
  const originalEnv = {
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    ZHIPU_API_KEY: process.env.ZHIPU_API_KEY,
    TENCENT_API_KEY: process.env.TENCENT_API_KEY,
  };

  process.env.DEEPSEEK_API_KEY = "test-key";
  delete process.env.GEMINI_API_KEY;
  delete process.env.ZHIPU_API_KEY;
  delete process.env.TENCENT_API_KEY;

  try {
    const { client } = await import(`./client.js?test=${Date.now()}`);
    assert.equal(client.getActiveModel().name, "deepseek-v4-flash");
    assert.deepEqual(
      client.listModels().map((model: { name: string }) => model.name),
      ["deepseek-v4-flash", "deepseek-v4-pro"]
    );
  } finally {
    restoreEnv("DEEPSEEK_API_KEY", originalEnv.DEEPSEEK_API_KEY);
    restoreEnv("GEMINI_API_KEY", originalEnv.GEMINI_API_KEY);
    restoreEnv("ZHIPU_API_KEY", originalEnv.ZHIPU_API_KEY);
    restoreEnv("TENCENT_API_KEY", originalEnv.TENCENT_API_KEY);
  }
});

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}
