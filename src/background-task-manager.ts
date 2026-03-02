import { EventEmitter } from "node:events";
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";

export type BackgroundTaskStatus = "running" | "completed" | "failed" | "killed";

export type BackgroundTaskType = "shell" | "sub_agent";

export interface BackgroundTaskInfo {
  taskId: string;
  type: BackgroundTaskType;
  command: string;
  description?: string;
  status: BackgroundTaskStatus;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  startedAt: number;
  completedAt: number | null;
  /** sub_agent 任务的返回结果 */
  result?: string;
  /** sub_agent 名称（用于展示） */
  agentName?: string;
}

interface ShellTaskEntry extends BackgroundTaskInfo {
  type: "shell";
  process: ChildProcess;
}

interface PromiseTaskEntry extends BackgroundTaskInfo {
  type: "sub_agent";
}

type BackgroundTaskEntry = ShellTaskEntry | PromiseTaskEntry;

export interface BackgroundTaskManagerEventMap {
  task_started: [BackgroundTaskInfo];
  task_complete: [BackgroundTaskInfo];
}

const MAX_TASKS = 50;
const MAX_LOG_SIZE = 100 * 1024; // 100KB

export class BackgroundTaskManager extends EventEmitter<BackgroundTaskManagerEventMap> {
  private tasks = new Map<string, BackgroundTaskEntry>();

  private generateShellId(): string {
    return `bg-${randomBytes(4).toString("hex")}`;
  }

  private generatePromiseId(): string {
    return `sa-${randomBytes(4).toString("hex")}`;
  }

  /**
   * 清理旧任务，防止内存无限增长
   * 保留最近的 MAX_TASKS 个任务（优先移除已完成的）
   */
  private pruneTasks() {
    if (this.tasks.size < MAX_TASKS) return;

    // 找出所有非运行状态的任务
    const finishedEntries = Array.from(this.tasks.entries())
      .filter(([_, e]) => e.status !== "running")
      .sort((a, b) => (a[1].completedAt || 0) - (b[1].completedAt || 0)); // 按完成时间排序（最老的在前）

    const toRemove = this.tasks.size - MAX_TASKS + 1; // 腾出至少 1 个位置
    let removedCount = 0;

    for (const [id] of finishedEntries) {
      if (removedCount >= toRemove) break;
      this.tasks.delete(id);
      removedCount++;
    }
  }

  startTask(command: string, description?: string): BackgroundTaskInfo {
    this.pruneTasks();
    const taskId = this.generateShellId();
    const child = spawn("sh", ["-c", command], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    const entry: ShellTaskEntry = {
      taskId,
      type: "shell",
      command,
      description,
      status: "running",
      exitCode: null,
      stdout: "",
      stderr: "",
      startedAt: Date.now(),
      completedAt: null,
      process: child,
    };

    this.tasks.set(taskId, entry);

    const appendLog = (type: "stdout" | "stderr", chunk: Buffer) => {
      const str = chunk.toString();
      entry[type] += str;
      // 简单的日志截断策略：如果超过限制，保留后半部分
      if (entry[type].length > MAX_LOG_SIZE) {
        entry[type] = "...[Truncated]\n" + entry[type].slice(-MAX_LOG_SIZE);
      }
    };

    child.stdout?.on("data", (chunk: Buffer) => appendLog("stdout", chunk));
    child.stderr?.on("data", (chunk: Buffer) => appendLog("stderr", chunk));

    child.on("close", (code, signal) => {
      if (entry.status === "killed") {
        // Already marked as killed by killTask()
        return;
      }
      
      if (code === 0) {
        entry.status = "completed";
      } else {
        entry.status = "failed";
      }
      entry.exitCode = code;
      entry.completedAt = Date.now();
      this.emit("task_complete", this.toInfo(entry));
    });

    child.on("error", (err) => {
      if (entry.status === "killed") return;
      
      entry.status = "failed";
      entry.stderr += `\nProcess error: ${err.message}`;
      entry.completedAt = Date.now();
      this.emit("task_complete", this.toInfo(entry));
    });

    const info = this.toInfo(entry);
    this.emit("task_started", info);
    return info;
  }

  /**
   * 启动一个 Promise 类型的后台任务（如子 Agent）。
   * resolve 的值作为 result 字段存储。
   */
  startPromiseTask(
    promise: Promise<string>,
    options: { agentName: string; description?: string; timeout?: number }
  ): BackgroundTaskInfo {
    this.pruneTasks();
    const taskId = this.generatePromiseId();

    const entry: PromiseTaskEntry = {
      taskId,
      type: "sub_agent",
      command: `[SubAgent:${options.agentName}]`,
      description: options.description,
      agentName: options.agentName,
      status: "running",
      exitCode: null,
      stdout: "",
      stderr: "",
      startedAt: Date.now(),
      completedAt: null,
    };

    this.tasks.set(taskId, entry);

    const timeoutMs = options.timeout ?? 5 * 60 * 1000; // 默认 5 分钟超时
    let timeoutTimer: NodeJS.Timeout;

    const timeoutPromise = new Promise<string>((_, reject) => {
      timeoutTimer = setTimeout(() => {
        reject(new Error(`Task timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    Promise.race([promise, timeoutPromise])
      .then((result) => {
        clearTimeout(timeoutTimer);
        if (entry.status === "killed") return;

        entry.status = "completed";
        entry.result = result;
        entry.completedAt = Date.now();
        this.emit("task_complete", this.toInfo(entry));
      })
      .catch((err) => {
        clearTimeout(timeoutTimer);
        if (entry.status === "killed") return;

        entry.status = "failed";
        entry.result = err instanceof Error ? err.message : String(err);
        entry.completedAt = Date.now();
        this.emit("task_complete", this.toInfo(entry));
      });

    const info = this.toInfo(entry);
    this.emit("task_started", info);
    return info;
  }

  getTask(taskId: string): BackgroundTaskInfo | undefined {
    const entry = this.tasks.get(taskId);
    return entry ? this.toInfo(entry) : undefined;
  }

  listTasks(): BackgroundTaskInfo[] {
    return Array.from(this.tasks.values()).map((e) => this.toInfo(e));
  }

  listRunning(): BackgroundTaskInfo[] {
    return Array.from(this.tasks.values())
      .filter((e) => e.status === "running")
      .map((e) => this.toInfo(e));
  }

  killTask(taskId: string): boolean {
    const entry = this.tasks.get(taskId);
    if (!entry || entry.status !== "running") return false;
    
    entry.status = "killed";
    entry.completedAt = Date.now();
    
    if (entry.type === "shell") {
      entry.process.kill("SIGTERM");
    }
    // For Promise tasks, we can't cancel the promise but we set status to killed
    // so the .then/.catch callbacks will ignore the result.
    
    return true;
  }

  killAll(): void {
    for (const entry of this.tasks.values()) {
      if (entry.status === "running") {
        this.killTask(entry.taskId);
      }
    }
  }

  private toInfo(entry: BackgroundTaskEntry): BackgroundTaskInfo {
    return {
      taskId: entry.taskId,
      type: entry.type,
      command: entry.command,
      description: entry.description,
      status: entry.status,
      exitCode: entry.exitCode,
      stdout: entry.stdout,
      stderr: entry.stderr,
      startedAt: entry.startedAt,
      completedAt: entry.completedAt,
      result: entry.result,
      agentName: entry.agentName,
    };
  }
}
