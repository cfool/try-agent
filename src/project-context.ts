export interface ProjectContext {
  datetime: string;
  timeZone: string;
  localDatetime: string;
  localDate: string;
}

/**
 * 收集当前运行时信息。
 */
export function getProjectContext(): ProjectContext {
  const now = getRuntimeNow();
  const timeZone = getRuntimeTimeZone();
  return {
    datetime: now.toISOString(),
    timeZone,
    localDatetime: formatInTimeZone(now, timeZone),
    localDate: dateKeyInTimeZone(now, timeZone),
  };
}

/**
 * 将运行时信息格式化为可嵌入提示词的文本块。
 */
export function formatProjectContext(info: ProjectContext): string {
  const lines = [
    "<runtime-info>",
    `Current time (UTC): ${info.datetime}`,
    `Current timezone: ${info.timeZone}`,
    `Current local time: ${info.localDatetime}`,
    `Current local date (today): ${info.localDate}`,
    "</runtime-info>",
  ];
  return lines.join("\n");
}

export function getRuntimeNow(): Date {
  const configured = process.env.CHAT_CURRENT_TIME;
  if (configured) {
    const parsed = new Date(configured);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return new Date();
}

export function getRuntimeTimeZone(): string {
  return (
    process.env.CHAT_TIME_ZONE ||
    process.env.TZ ||
    Intl.DateTimeFormat().resolvedOptions().timeZone ||
    "Asia/Shanghai"
  );
}

export function formatInTimeZone(date: Date, timeZone: string): string {
  const parts = dateParts(date, timeZone);
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

export function dateKeyInTimeZone(date: Date, timeZone: string): string {
  const parts = dateParts(date, timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function dateParts(date: Date, timeZone: string): Record<string, string> {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return Object.fromEntries(
    formatter.formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
}
