import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { dateKeyInTimeZone, formatInTimeZone, getRuntimeTimeZone } from "./project-context.js";

export type ChatLogRole = "user" | "assistant" | "system";

export interface ChatLogEntry {
  id: string;
  timestamp: string;
  role: ChatLogRole;
  text: string;
}

export interface ChatHistoryManagerOptions {
  logDir?: string;
}

export interface HistoryQuery {
  date?: string;
  month?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export interface ModelHistoryContextOptions {
  /** 最近多少个有聊天记录的日期。 */
  days?: number;
  /** 当前时间，主要用于测试；默认使用当前系统时间。 */
  now?: Date;
  /** 当前时区，默认使用运行时配置。 */
  timeZone?: string;
  /** 在日期窗口内最多保留多少条；不传表示保留窗口内全部记录。 */
  limit?: number;
}

export class ChatHistoryManager {
  private readonly logDir: string;

  constructor(options: ChatHistoryManagerOptions = {}) {
    this.logDir = resolve(options.logDir ?? ".agent/chat-logs");
  }

  appendTurn(userText: string, assistantText: string, timestamp = new Date()): void {
    this.append({ role: "user", text: userText }, timestamp);
    this.append({ role: "assistant", text: assistantText }, timestamp);
  }

  append(
    entry: Pick<ChatLogEntry, "role" | "text">,
    timestamp = new Date()
  ): ChatLogEntry {
    this.ensureLogDir();

    const record: ChatLogEntry = {
      id: `${timestamp.toISOString()}-${entry.role}-${Math.random().toString(36).slice(2, 10)}`,
      timestamp: timestamp.toISOString(),
      role: entry.role,
      text: entry.text,
    };

    appendFileSync(this.fileForDate(dateKey(timestamp)), `${JSON.stringify(record)}\n`, "utf-8");
    return record;
  }

  list(query: HistoryQuery = {}): ChatLogEntry[] {
    let entries: ChatLogEntry[];
    if (query.date) {
      entries = this.readFileEntries(this.fileForDate(query.date));
    } else if (query.month) {
      const month = query.month;
      entries = this.logFiles()
        .filter((file) => file.startsWith(month))
        .flatMap((file) => this.readFileEntries(join(this.logDir, file)));
    } else {
      entries = this.logFiles()
        .filter((file) => this.fileIsInRange(file, query.startDate, query.endDate))
        .flatMap((file) => this.readFileEntries(join(this.logDir, file)));
    }

    const sorted = entries.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    return typeof query.limit === "number" ? sorted.slice(-query.limit) : sorted;
  }

  search(keyword: string, query: HistoryQuery = {}): ChatLogEntry[] {
    const normalized = keyword.trim().toLowerCase();
    if (!normalized) return [];

    const matches = this.list(query).filter((entry) =>
      entry.text.toLowerCase().includes(normalized)
    );

    return typeof query.limit === "number" ? matches.slice(-query.limit) : matches;
  }

  loadRecent(limit = 20): ChatLogEntry[] {
    return this.list({ limit });
  }

  formatForModelContext(options: ModelHistoryContextOptions | number = {}): string {
    const normalized =
      typeof options === "number" ? { limit: options } : options;
    const now = normalized.now ?? new Date();
    const timeZone = normalized.timeZone ?? getRuntimeTimeZone();
    const dates = this.selectRecentRecordDates(normalized.days);
    const entries = dates.length > 0
      ? dates.flatMap((date) => this.list({ date }))
      : this.list({ limit: normalized.limit });
    if (entries.length === 0) return "";

    const lines: string[] = [];
    let currentDate = "";
    for (const entry of entries) {
      const entryDate = entry.timestamp.slice(0, 10);
      if (entryDate !== currentDate) {
        currentDate = entryDate;
        lines.push(`## ${currentDate}`);
      }
      const speaker = entry.role === "user" ? "用户" : entry.role === "assistant" ? "机器人" : "系统";
      lines.push(`[${entry.timestamp}] ${speaker}: ${entry.text}`);
    }

    return [
      `当前对话时间: ${now.toISOString()}`,
      `当前对话时区: ${timeZone}`,
      `当前本地时间: ${formatInTimeZone(now, timeZone)}`,
      `今天日期: ${dateKeyInTimeZone(now, timeZone)}`,
      dates.length > 0
        ? `以下是最近 ${normalized.days ?? dates.length} 个有聊天记录的日期（${dates[0]} 至 ${dates[dates.length - 1]}），按实际发生时间升序排列。`
        : "以下是历史聊天记录，按实际发生时间升序排列。",
      "这些记录不是当前刚发生的对话；回答时必须根据每条记录的时间戳判断它属于过去的哪一天或哪一年。",
      "不要把最后一条历史记录的日期当作今天；今天只以上面的“今天日期”为准。",
      ...lines,
    ].join("\n");
  }

  getLogDir(): string {
    return this.logDir;
  }

  private ensureLogDir(): void {
    mkdirSync(this.logDir, { recursive: true });
  }

  private fileForDate(date: string): string {
    return join(this.logDir, `${date}.jsonl`);
  }

  private logFiles(): string[] {
    if (!existsSync(this.logDir)) return [];
    return readdirSync(this.logDir)
      .filter((name) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(name))
      .sort();
  }

  private fileIsInRange(fileName: string, startDate?: string, endDate?: string): boolean {
    const date = fileName.slice(0, 10);
    if (startDate && date < startDate) return false;
    if (endDate && date > endDate) return false;
    return true;
  }

  private selectRecentRecordDates(days?: number): string[] {
    const limit = days ?? 10;
    if (limit <= 0) return [];

    return this.logFiles()
      .map((file) => file.slice(0, 10))
      .slice(-limit);
  }

  private readFileEntries(filePath: string): ChatLogEntry[] {
    if (!existsSync(filePath)) return [];

    return readFileSync(filePath, "utf-8")
      .split("\n")
      .filter(Boolean)
      .flatMap((line) => {
        try {
          return [JSON.parse(line) as ChatLogEntry];
        } catch {
          return [];
        }
      });
  }
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
