import assert from "node:assert/strict";
import test from "node:test";
import { formatProjectContext, getProjectContext } from "./project-context.js";

test("formats model context with current time only", () => {
  const context = formatProjectContext({
    datetime: "2026-07-15T08:02:14.232Z",
    timeZone: "Asia/Shanghai",
    localDatetime: "2026-07-15 16:02:14",
    localDate: "2026-07-15",
  });

  assert.equal(
    context,
    [
      "<runtime-info>",
      "Current time (UTC): 2026-07-15T08:02:14.232Z",
      "Current timezone: Asia/Shanghai",
      "Current local time: 2026-07-15 16:02:14",
      "Current local date (today): 2026-07-15",
      "</runtime-info>",
    ].join("\n")
  );
});

test("uses CHAT_CURRENT_TIME as the runtime time when configured", () => {
  const original = process.env.CHAT_CURRENT_TIME;
  const originalTimeZone = process.env.CHAT_TIME_ZONE;
  process.env.CHAT_CURRENT_TIME = "2023-09-10T23:30:00+08:00";
  process.env.CHAT_TIME_ZONE = "Asia/Shanghai";

  try {
    assert.deepEqual(getProjectContext(), {
      datetime: "2023-09-10T15:30:00.000Z",
      timeZone: "Asia/Shanghai",
      localDatetime: "2023-09-10 23:30:00",
      localDate: "2023-09-10",
    });
  } finally {
    if (original === undefined) {
      delete process.env.CHAT_CURRENT_TIME;
    } else {
      process.env.CHAT_CURRENT_TIME = original;
    }
    if (originalTimeZone === undefined) {
      delete process.env.CHAT_TIME_ZONE;
    } else {
      process.env.CHAT_TIME_ZONE = originalTimeZone;
    }
  }
});
