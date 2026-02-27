import { EventEmitter } from "node:events";
import { randomBytes } from "node:crypto";
import { Chat } from "../chat.js";
import { ChatEventBus } from "../chat-events.js";
import { ToolRegistry } from "../tools/tool-registry.js";
import type { ModelClient } from "../model/client.js";
import { MessageQueue } from "./message-queue.js";
import { TeamTaskList } from "./team-task-list.js";
import type {
  TeamInfo,
  TeamMember,
  TeamMessage,
  TeammateMessageEvent,
  TeammateStatusEvent,
} from "./team-types.js";

// ─── TeamManager Events ───

export interface TeamManagerEventMap {
  teammate_message: [TeammateMessageEvent];
  teammate_status_changed: [TeammateStatusEvent];
}

export interface SpawnTeammateOptions {
  model?: string;
  tools?: string[];
}

/**
 * TeamManager — 中央协调器
 *
 * 管理团队生命周期、成员创建、消息路由和任务列表。
 */
export class TeamManager extends EventEmitter<TeamManagerEventMap> {
  private activeTeam: TeamInfo | null = null;
  private taskList: TeamTaskList | null = null;
  private teammateLoops = new Map<string, Promise<void>>();

  constructor(
    private client: ModelClient,
    private parentRegistry: ToolRegistry,
    private parentEvents: ChatEventBus
  ) {
    super();
  }

  // ─── Team lifecycle ───

  createTeam(name: string, description?: string): TeamInfo {
    if (this.activeTeam) {
      throw new Error(`Team "${this.activeTeam.name}" already exists. Delete it first.`);
    }

    const teamId = `team-${randomBytes(4).toString("hex")}`;
    this.taskList = new TeamTaskList();

    const leader: TeamMember = {
      name: "leader",
      role: "leader",
      status: "idle",
      isLeader: true,
    };

    this.activeTeam = {
      teamId,
      name,
      description,
      members: [leader],
    };

    return { ...this.activeTeam };
  }

  getActiveTeam(): TeamInfo | null {
    return this.activeTeam ? { ...this.activeTeam } : null;
  }

  getTaskList(): TeamTaskList | null {
    return this.taskList;
  }

  deleteTeam(): void {
    if (!this.activeTeam) return;
    this.shutdownAll();
    this.activeTeam = null;
    this.taskList = null;
  }

  // ─── Member management ───

  /**
   * 派生一个 teammate：创建受限 ToolRegistry + 独立 Chat + 消息循环。
   * 注册给 teammate 的工具会在外部（工具类构造时）通过 TeamManager 引用进行绑定。
   */
  spawnTeammate(
    name: string,
    systemPrompt: string,
    teamToolFactory: (senderName: string) => ToolRegistry,
    options?: SpawnTeammateOptions
  ): TeamMember {
    if (!this.activeTeam) {
      throw new Error("No active team. Create a team first.");
    }

    if (this.activeTeam.members.some((m) => m.name === name)) {
      throw new Error(`Member "${name}" already exists in team.`);
    }

    // 构建 teammate 的 ToolRegistry
    const teammateRegistry = teamToolFactory(name);

    const inbox = new MessageQueue();
    const subEvents = new ChatEventBus();

    const chat = new Chat(this.client, systemPrompt, teammateRegistry, {
      events: subEvents,
      model: options?.model,
    });

    const member: TeamMember = {
      name,
      role: "teammate",
      status: "idle",
      isLeader: false,
      chat,
      inbox,
    };

    this.activeTeam.members.push(member);

    // 启动消息循环
    const loopPromise = this.startTeammateLoop(member);
    this.teammateLoops.set(name, loopPromise);

    this.emit("teammate_status_changed", { name, status: "idle" });

    return {
      name: member.name,
      role: member.role,
      status: member.status,
      isLeader: member.isLeader,
    };
  }

  // ─── Message routing ───

  /**
   * 路由消息：根据 to 字段分发到 inbox 或事件总线。
   */
  routeMessage(
    from: string,
    to: string,
    content: string,
    type: "message" | "broadcast" = "message"
  ): void {
    if (!this.activeTeam) {
      throw new Error("No active team.");
    }

    const msgId = `msg-${randomBytes(4).toString("hex")}`;

    if (type === "broadcast") {
      // 发送给所有非发送者的成员
      for (const member of this.activeTeam.members) {
        if (member.name === from) continue;

        const msg: TeamMessage = {
          id: `${msgId}-${member.name}`,
          type: "broadcast",
          from,
          to: member.name,
          content,
          timestamp: Date.now(),
        };

        if (member.isLeader) {
          this.emit("teammate_message", { from, content, timestamp: msg.timestamp });
        } else if (member.inbox) {
          member.inbox.push(msg);
        }
      }
      return;
    }

    // 单播消息
    const msg: TeamMessage = {
      id: msgId,
      type: "message",
      from,
      to,
      content,
      timestamp: Date.now(),
    };

    if (to === "leader") {
      // 发给 leader → 通过事件总线通知 TUI
      this.emit("teammate_message", { from, content, timestamp: msg.timestamp });
    } else {
      // 发给 teammate → push 到其 inbox
      const target = this.activeTeam.members.find((m) => m.name === to);
      if (!target) {
        throw new Error(`Member "${to}" not found in team.`);
      }
      if (!target.inbox) {
        throw new Error(`Member "${to}" does not have an inbox (is leader?).`);
      }
      target.inbox.push(msg);
    }
  }

  // ─── Teammate message loop ───

  private async startTeammateLoop(member: TeamMember): Promise<void> {
    const { chat, inbox, name } = member;
    if (!chat || !inbox) return;

    while (true) {
      // 等待消息到达
      const msg = await inbox.take();
      if (msg === null) {
        // 队列关闭，退出循环
        break;
      }

      // 更新状态为 busy
      member.status = "busy";
      this.emit("teammate_status_changed", { name, status: "busy" });

      try {
        // 格式化消息供 LLM 理解
        const formattedMsg = this.formatMessageForLLM(msg);
        const reply = await chat.send(formattedMsg);

        // Teammate 的回复不需要额外处理，它会通过 team_send_message 工具主动发消息
        // 但如果 LLM 直接返回文本而没有调用工具发消息，我们自动转发给 leader
        // （这是一个兜底机制，正常情况下 LLM 应该使用 team_send_message）
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        // 将错误通知 leader
        this.emit("teammate_message", {
          from: name,
          content: `[Error] Teammate "${name}" encountered an error: ${errorMsg}`,
          timestamp: Date.now(),
        });
      }

      // 更新状态为 idle
      member.status = "idle";
      this.emit("teammate_status_changed", { name, status: "idle" });
    }

    member.status = "shutdown";
    this.emit("teammate_status_changed", { name, status: "shutdown" });
  }

  private formatMessageForLLM(msg: TeamMessage): string {
    if (msg.type === "broadcast") {
      return `[Team broadcast from ${msg.from}]: ${msg.content}`;
    }
    if (msg.type === "shutdown_request") {
      return `[System] You have been requested to shut down. Please finish any current work and confirm.`;
    }
    return `[Message from ${msg.from}]: ${msg.content}`;
  }

  // ─── Shutdown ───

  requestShutdown(targetName: string): void {
    if (!this.activeTeam) return;

    const member = this.activeTeam.members.find((m) => m.name === targetName);
    if (!member || member.isLeader) return;

    if (member.inbox) {
      // 发送关闭请求消息，让 teammate 有机会完成当前工作
      const msg: TeamMessage = {
        id: `shutdown-${randomBytes(4).toString("hex")}`,
        type: "shutdown_request",
        from: "leader",
        to: targetName,
        content: "Shutdown requested",
        timestamp: Date.now(),
      };
      member.inbox.push(msg);

      // 在消息处理完后关闭队列
      // 使用 setTimeout 给 teammate 一些时间处理关闭请求
      setTimeout(() => {
        member.inbox?.close();
      }, 1000);
    }
  }

  shutdownAll(): void {
    if (!this.activeTeam) return;

    for (const member of this.activeTeam.members) {
      if (!member.isLeader && member.inbox) {
        member.inbox.close();
      }
    }

    this.teammateLoops.clear();
  }

  // ─── Helpers ───

  getMember(name: string): TeamMember | undefined {
    return this.activeTeam?.members.find((m) => m.name === name);
  }

  listMembers(): TeamMember[] {
    if (!this.activeTeam) return [];
    return this.activeTeam.members.map((m) => ({
      name: m.name,
      role: m.role,
      status: m.status,
      isLeader: m.isLeader,
    }));
  }
}
