import { DeepSeekProvider } from "./providers/deepseek.js";
import { GeminiProvider } from "./providers/gemini.js";
import { TencentProvider } from "./providers/tencent.js";
import type { Message, ModelProvider, SendMessageOptions, SendMessageResult, StreamChunk } from "./providers/types.js";
import { ZhiPuProvider } from "./providers/zhipu.js";

export interface ModelConfig {
  name: string;
  alias?: string;
  provider: ModelProvider;
}

export class ModelClient {
  private providers = new Map<string, ModelConfig>();
  private currentModel: string | null = null;

  registerModel(model: ModelConfig): void {
    this.providers.set(model.name, model);
    if (!this.currentModel) {
      this.currentModel = model.name;
    }
  }

  use(model: string): void {
    if (!this.providers.has(model)) {
      throw new Error(
        `Unknown model "${model}". Available: ${[...this.providers.keys()].join(", ")}`
      );
    }
    this.currentModel = model;
  }

  getActiveModel(): ModelConfig {
    if (!this.currentModel || !this.providers.has(this.currentModel)) {
      throw new Error("No model registered.");
    }
    return this.providers.get(this.currentModel)!;
  }

  /** Return all registered models with their active status. */
  listModels(): Array<{ name: string; alias?: string; active: boolean }> {
    return [...this.providers.values()].map((m) => ({
      name: m.name,
      alias: m.alias,
      active: m.name === this.currentModel,
    }));
  }

  async sendMessage(messages: Message[], options?: SendMessageOptions): Promise<SendMessageResult> {
    const modelName = options?.model ?? this.currentModel;
    if (!modelName || !this.providers.has(modelName)) {
      throw new Error(
        `Model "${modelName}" not found. Available: ${[...this.providers.keys()].join(", ")}`
      );
    }
    const provider = this.providers.get(modelName)!.provider;
    return provider.sendMessage(messages, options);
  }

  async *streamMessage(
    messages: Message[],
    options?: SendMessageOptions
  ): AsyncGenerator<StreamChunk, void, unknown> {
    const modelName = options?.model ?? this.currentModel;
    if (!modelName || !this.providers.has(modelName)) {
      throw new Error(
        `Model "${modelName}" not found. Available: ${[...this.providers.keys()].join(", ")}`
      );
    }
    const provider = this.providers.get(modelName)!.provider;
    yield* provider.streamMessage(messages, options);
  }
}

const client = new ModelClient();

// Register available providers based on env vars.
// DeepSeek V4 Flash is registered first so it becomes the default model when available.
const deepseekKey = process.env.DEEPSEEK_API_KEY;
if (deepseekKey) {
  client.registerModel({
    name: 'deepseek-v4-flash',
    alias: 'DeepSeek-V4-Flash',
    provider: new DeepSeekProvider({ apiKey: deepseekKey, model: 'deepseek-v4-flash' })
  });
  client.registerModel({
    name: 'deepseek-v4-pro',
    alias: 'DeepSeek-V4-Pro',
    provider: new DeepSeekProvider({ apiKey: deepseekKey, model: 'deepseek-v4-pro' })
  });
}

const geminiKey = process.env.GEMINI_API_KEY;
if (geminiKey) {
  client.registerModel({
    name: 'gemini-3-flash-preview',
    alias: 'Gemini-3-Flash',
    provider: new GeminiProvider({ apiKey: geminiKey, model: 'gemini-3-flash-preview' }),
  });
}

const zhipuKey = process.env.ZHIPU_API_KEY;
if (zhipuKey) {
  client.registerModel({
    name: 'glm-5',
    alias: 'GLM-5',
    provider: new ZhiPuProvider({ apiKey: zhipuKey, model: 'glm-5' })
  });
}

const tencentKey = process.env.TENCENT_API_KEY;
if (tencentKey) {
  client.registerModel({
    name: 'hunyuan-turbos-latest',
    alias: 'Hunyuan-Turbos',
    provider: new TencentProvider({ apiKey: tencentKey, model: 'hunyuan-turbos-latest' })
  });
}

export { client };
