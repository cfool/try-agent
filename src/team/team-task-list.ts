import type { TeamTask, TaskStatus } from "./team-types.js";

export interface CreateTaskInput {
  subject: string;
  description?: string;
  owner?: string;
  blockedBy?: string[];
}

export interface UpdateTaskInput {
  status?: TaskStatus;
  owner?: string;
  subject?: string;
  description?: string;
  addBlocks?: string[];
  addBlockedBy?: string[];
}

export class TeamTaskList {
  private tasks = new Map<string, TeamTask>();
  private nextId = 1;

  create(input: CreateTaskInput): TeamTask {
    const id = String(this.nextId++);
    const task: TeamTask = {
      id,
      subject: input.subject,
      description: input.description,
      status: "pending",
      owner: input.owner,
      blocks: [],
      blockedBy: input.blockedBy ? [...input.blockedBy] : [],
    };

    this.tasks.set(id, task);

    // 维护双向引用：如果本任务 blockedBy X，则 X.blocks 加入本任务
    for (const blockerId of task.blockedBy) {
      const blocker = this.tasks.get(blockerId);
      if (blocker && !blocker.blocks.includes(id)) {
        blocker.blocks.push(id);
      }
    }

    return { ...task };
  }

  get(id: string): TeamTask | undefined {
    const task = this.tasks.get(id);
    return task ? { ...task } : undefined;
  }

  list(): TeamTask[] {
    return Array.from(this.tasks.values()).map((t) => ({ ...t }));
  }

  /**
   * 列出可认领的任务：pending + 无 owner + blockedBy 全部 completed
   */
  listAvailable(): TeamTask[] {
    return Array.from(this.tasks.values())
      .filter((t) => {
        if (t.status !== "pending") return false;
        if (t.owner) return false;
        // 所有阻塞任务必须已完成
        return t.blockedBy.every((blockerId) => {
          const blocker = this.tasks.get(blockerId);
          return blocker?.status === "completed";
        });
      })
      .map((t) => ({ ...t }));
  }

  update(id: string, patch: UpdateTaskInput): TeamTask | undefined {
    const task = this.tasks.get(id);
    if (!task) return undefined;

    if (patch.status !== undefined) task.status = patch.status;
    if (patch.owner !== undefined) task.owner = patch.owner;
    if (patch.subject !== undefined) task.subject = patch.subject;
    if (patch.description !== undefined) task.description = patch.description;

    if (patch.addBlocks) {
      for (const targetId of patch.addBlocks) {
        if (!task.blocks.includes(targetId)) {
          task.blocks.push(targetId);
        }
        // 维护双向引用
        const target = this.tasks.get(targetId);
        if (target && !target.blockedBy.includes(id)) {
          target.blockedBy.push(id);
        }
      }
    }

    if (patch.addBlockedBy) {
      for (const blockerId of patch.addBlockedBy) {
        if (!task.blockedBy.includes(blockerId)) {
          task.blockedBy.push(blockerId);
        }
        // 维护双向引用
        const blocker = this.tasks.get(blockerId);
        if (blocker && !blocker.blocks.includes(id)) {
          blocker.blocks.push(id);
        }
      }
    }

    return { ...task };
  }

  delete(id: string): boolean {
    const task = this.tasks.get(id);
    if (!task) return false;

    // 从所有引用中移除
    for (const otherId of task.blocks) {
      const other = this.tasks.get(otherId);
      if (other) {
        other.blockedBy = other.blockedBy.filter((bid) => bid !== id);
      }
    }
    for (const otherId of task.blockedBy) {
      const other = this.tasks.get(otherId);
      if (other) {
        other.blocks = other.blocks.filter((bid) => bid !== id);
      }
    }

    return this.tasks.delete(id);
  }
}
