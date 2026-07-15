import type { ChatHistoryManager, HistoryQuery } from "../chat-history-manager.js";
import { Tool, ToolDefinition, ToolExecuteResult } from "./tool-registry.js";

export class SearchChatHistory implements Tool {
  definition: ToolDefinition = {
    name: "search_chat_history",
    description:
      "Search timestamped chat history logs by keyword. Use this when the current context does not contain enough historical conversation detail.",
    parameters: {
      type: "object",
      properties: {
        keyword: {
          type: "string",
          description:
            "Keyword to search in historical chat messages. If you only want to browse a date, pass the date and use a date-like keyword.",
        },
        date: {
          type: "string",
          description: "Optional date filter in YYYY-MM-DD or YYYY-MM format.",
        },
        limit: {
          type: "number",
          description: "Maximum number of matching entries to return. Default: 20.",
        },
      },
      required: ["keyword"],
    },
  };

  constructor(private readonly historyManager: ChatHistoryManager) {}

  displayArgs(params: Record<string, unknown>): string {
    const keyword = String(params.keyword ?? "");
    const date = typeof params.date === "string" ? ` date=${params.date}` : "";
    const limit = typeof params.limit === "number" ? ` limit=${params.limit}` : "";
    return `"${keyword}"${date}${limit}`;
  }

  async execute(params: Record<string, unknown>): Promise<ToolExecuteResult> {
    const keyword = String(params.keyword ?? "").trim();
    if (!keyword) {
      throw new Error("keyword is required");
    }

    const query: HistoryQuery = {
      limit: typeof params.limit === "number" ? params.limit : 20,
    };
    if (typeof params.date === "string" && params.date.trim()) {
      const date = params.date.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        query.date = date;
      } else if (/^\d{4}-\d{2}$/.test(date)) {
        query.month = date;
      } else {
        throw new Error("date must be YYYY-MM-DD or YYYY-MM");
      }
    }

    const entries = isDateLikeKeyword(keyword) && (query.date || query.month)
      ? this.historyManager.list(query)
      : this.historyManager.search(keyword, query);
    const data = {
      keyword,
      count: entries.length,
      entries: entries.map((entry) => ({
        timestamp: entry.timestamp,
        role: entry.role,
        text: entry.text,
      })),
    };

    return {
      data,
      displayText: `Found ${entries.length} chat history entries`,
    };
  }
}

function isDateLikeKeyword(keyword: string): boolean {
  return (
    /^\d{4}年\d{1,2}月\d{1,2}[日号]?$/.test(keyword) ||
    /^\d{1,2}月\d{1,2}[日号]?$/.test(keyword) ||
    /^\d{4}-\d{2}(-\d{2})?$/.test(keyword)
  );
}
