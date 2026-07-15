import React, { useState, useCallback, useEffect, useRef } from "react";
import { Box, useApp } from "ink";
import { StatusBar } from "./StatusBar.js";
import { MessageList } from "./MessageList.js";
import { InputBox } from "./InputBox.js";
import { WelcomeBox } from "./WelcomeBox.js";
import { AgentsPanel } from "./AgentsPanel.js";
import { SkillsPanel } from "./SkillsPanel.js";
import { ModelsPanel } from "./ModelsPanel.js";
import { BackgroundTaskBar } from "./BackgroundTaskBar.js";
import { useChat } from "../use-chat.js";
import type { AppContext } from "../types.js";
import type { ChatLogEntry } from "../../chat-history-manager.js";

interface AppProps {
  ctx: AppContext;
}

export const App: React.FC<AppProps> = ({ ctx }) => {
  const { messages, loading, modelName, backgroundTasks, sendMessage, sendSystemMessage, newChat, switchModel, addSystemMessage } =
    useChat(ctx);
  const [input, setInput] = useState("");
  /** Which panel is currently open, or null for the normal input box */
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const app = useApp();

  // Ref that always holds the latest callbacks, read at invocation time by handlers
  const actionsRef = useRef({ sendMessage, sendSystemMessage, newChat, switchModel, addSystemMessage });
  actionsRef.current = { sendMessage, sendSystemMessage, newChat, switchModel, addSystemMessage };

  // Register built-in commands once on mount
  useEffect(() => {
    const { commands } = ctx;

    commands.register({
      name: "/exit",
      description: "Quit the application",
      handler: () => { ctx.bgManager.killAll(); ctx.mcpManager.close().then(() => app.exit()); },
    });

    commands.register({
      name: "/new",
      description: "Start a new chat",
      handler: () => actionsRef.current.newChat(),
    });

    commands.register({
      name: "/system",
      description: "Send a system message to the model: /system <message>",
      hasArg: true,
      handler: (args) => {
        if (!args.trim()) {
          actionsRef.current.addSystemMessage("请输入系统消息，例如：/system 请更新当前系统提示词");
          return;
        }
        actionsRef.current.sendSystemMessage(args);
      },
    });

    commands.register({
      name: "/history",
      description: "View chat history: /history [YYYY-MM-DD] [limit]",
      hasArg: true,
      handler: (args) => {
        const { date, limit } = parseHistoryArgs(args);
        const entries = ctx.historyManager.list({ date, limit });
        actionsRef.current.addSystemMessage(formatHistoryEntries(entries, "聊天记录"));
      },
    });

    commands.register({
      name: "/search",
      description: "Search chat history: /search <keyword> [YYYY-MM-DD]",
      hasArg: true,
      handler: (args) => {
        const { keyword, date } = parseSearchArgs(args);
        if (!keyword) {
          actionsRef.current.addSystemMessage("请输入搜索关键字，例如：/search TypeScript");
          return;
        }
        const entries = ctx.historyManager.search(keyword, { date, limit: 20 });
        actionsRef.current.addSystemMessage(formatHistoryEntries(entries, `搜索结果：${keyword}`));
      },
    });

    commands.register({
      name: "/model",
      description: "Select a model interactively",
      panel: "models",
      handler: () => {},
    });

    commands.register({
      name: "/agents",
      description: "List registered sub-agents",
      panel: "agents",
      handler: () => {},
    });

    commands.register({
      name: "/skills",
      description: "List registered skills",
      panel: "skills",
      handler: () => {},
    });

    // Register skill triggers as slash commands
    for (const skill of ctx.skillRegistry.list()) {
      commands.register({
        name: skill.trigger,
        description: `${skill.name}: ${skill.description}`,
        handler: (args) => {
          const injectedPrompt = ctx.skillLoader.load(skill, args);
          actionsRef.current.sendMessage(injectedPrompt);
        },
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = useCallback(
    (value: string) => {
      const text = value.trim();
      if (!text) return;

      setInput("");

      const result = ctx.commands.execute(text);
      if (result.matched) {
        if (result.panel) {
          setActivePanel(result.panel);
        }
        return;
      }

      sendMessage(text);
    },
    [ctx, sendMessage]
  );

  const handleClosePanel = useCallback(() => {
    setActivePanel(null);
  }, []);

  // Render the active panel, or fall back to InputBox
  const renderMiddle = () => {
    switch (activePanel) {
      case "agents":
        return (
          <AgentsPanel
            agents={ctx.subAgentRegistry.list()}
            onClose={handleClosePanel}
          />
        );
      case "skills":
        return (
          <SkillsPanel
            skills={ctx.skillRegistry.list()}
            onClose={handleClosePanel}
          />
        );
      case "models":
        return (
          <ModelsPanel
            models={ctx.client.listModels()}
            onClose={handleClosePanel}
            onSelect={(modelName) => {
              actionsRef.current.switchModel(modelName);
              setActivePanel(null);
            }}
          />
        );
      default:
        return (
          <InputBox
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            disabled={loading}
            commands={ctx.commands}
          />
        );
    }
  };

  return (
    <Box flexDirection="column" height="100%">
      <WelcomeBox />
      <MessageList messages={messages} />
      <BackgroundTaskBar tasks={backgroundTasks} />
      {renderMiddle()}
      <StatusBar modelName={modelName} loading={loading} backgroundTaskCount={backgroundTasks.length} />
    </Box>
  );
};

function parseHistoryArgs(args: string): { date?: string; limit?: number } {
  const parts = args.split(/\s+/).filter(Boolean);
  const date = parts.find(isDateArg);
  const limit = parts
    .map((part) => Number.parseInt(part, 10))
    .find((value) => Number.isFinite(value) && value > 0);

  return { date, limit: limit ?? 20 };
}

function parseSearchArgs(args: string): { keyword: string; date?: string } {
  const parts = args.split(/\s+/).filter(Boolean);
  const date = parts.find(isDateArg);
  const keyword = parts.filter((part) => part !== date).join(" ");
  return { keyword, date };
}

function isDateArg(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function formatHistoryEntries(entries: ChatLogEntry[], title: string): string {
  if (entries.length === 0) return `${title}\n没有找到匹配的聊天记录。`;

  const lines = entries.map((entry) => {
    const time = new Date(entry.timestamp).toLocaleString();
    const speaker = entry.role === "user" ? "用户" : "机器人";
    return `[${time}] ${speaker}: ${entry.text}`;
  });

  return `${title}\n${lines.join("\n")}`;
}
