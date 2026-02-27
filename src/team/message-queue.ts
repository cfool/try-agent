import type { TeamMessage } from "./team-types.js";

/**
 * 异步消息队列，支持阻塞式 take() 和非阻塞 drainAll()。
 * 用于 teammate 的收件箱：消息循环阻塞等待消息到达。
 */
export class MessageQueue {
  private queue: TeamMessage[] = [];
  private waitResolve: ((msg: TeamMessage | null) => void) | null = null;
  private closed = false;

  /**
   * 入队消息。如果有消费者在等待，直接唤醒。
   */
  push(msg: TeamMessage): void {
    if (this.closed) return;

    if (this.waitResolve) {
      const resolve = this.waitResolve;
      this.waitResolve = null;
      resolve(msg);
    } else {
      this.queue.push(msg);
    }
  }

  /**
   * 阻塞取出一条消息。
   * 队列为空时等待，直到有新消息入队或队列关闭。
   * 队列关闭后返回 null。
   */
  take(): Promise<TeamMessage | null> {
    if (this.queue.length > 0) {
      return Promise.resolve(this.queue.shift()!);
    }

    if (this.closed) {
      return Promise.resolve(null);
    }

    return new Promise<TeamMessage | null>((resolve) => {
      this.waitResolve = resolve;
    });
  }

  /**
   * 非阻塞取出所有消息。
   */
  drainAll(): TeamMessage[] {
    const msgs = this.queue.splice(0);
    return msgs;
  }

  /**
   * 关闭队列。所有等待中的 take() 将返回 null。
   */
  close(): void {
    this.closed = true;
    if (this.waitResolve) {
      const resolve = this.waitResolve;
      this.waitResolve = null;
      resolve(null);
    }
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get size(): number {
    return this.queue.length;
  }
}
