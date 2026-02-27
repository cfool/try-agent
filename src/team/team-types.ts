import type { Chat } from "../chat.js";
import type { MessageQueue } from "./message-queue.js";

// ─── Task ───

export type TaskStatus = "pending" | "in_progress" | "completed";

export interface TeamTask {
  id: string;
  subject: string;
  description?: string;
  status: TaskStatus;
  owner?: string;
  blocks: string[];
  blockedBy: string[];
}

// ─── Message ───

export type MessageType = "message" | "broadcast" | "shutdown_request" | "shutdown_response";

export interface TeamMessage {
  id: string;
  type: MessageType;
  from: string;
  to: string;
  content: string;
  timestamp: number;
}

// ─── Member ───

export type MemberStatus = "idle" | "busy" | "shutdown";

export interface TeamMember {
  name: string;
  role: string;
  status: MemberStatus;
  isLeader: boolean;
  chat?: Chat;
  inbox?: MessageQueue;
}

// ─── Team ───

export interface TeamInfo {
  teamId: string;
  name: string;
  description?: string;
  members: TeamMember[];
}

// ─── Events emitted by TeamManager ───

export interface TeammateMessageEvent {
  from: string;
  content: string;
  timestamp: number;
}

export interface TeammateStatusEvent {
  name: string;
  status: MemberStatus;
}
