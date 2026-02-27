# 多 Agent 团队协作系统 — 实现方案

## Context

当前项目已有一个 sub-agent 系统（`SubAgentTool`），但它是**一次性执行**模式：创建 Chat 实例 → 发送任务 → 返回结果 → 销毁。无法支持多个 Agent 持久运行、共享任务列表、互相通信的协作场景。

本方案在现有架构上增加一个**团队协作层**，参考 Claude Code 的 Team 机制，让主 Agent 可以创建团队、派生持久运行的 teammate、通过共享任务列表和消息系统进行协调。

## 架构设计

```
┌─────────────────────────────────────────────┐
│  Main Agent (Leader)                        │
│  Chat + ToolRegistry (含全部工具)            │
│  ┌──────────────────────────┐               │
│  │ team_create              │               │
│  │ spawn_teammate           │               │
│  │ team_task_create/list/   │  ← LLM 调用   │
│  │   update                 │               │
│  │ team_send_message        │               │
│  │ team_shutdown            │               │
│  └──────────┬───────────────┘               │
└─────────────┼───────────────────────────────┘
              │
     ┌────────▼────────┐
     │  TeamManager     │ ← 中央协调器
     │  - 团队生命周期   │
     │  - 消息路由       │
     │  - 任务列表管理   │
     └────┬───────┬─────┘
          │       │
   ┌──────▼──┐ ┌──▼───────┐
   │Teammate │ │Teammate  │  ← 各自独立的 Chat 实例
   │ "dev-1" │ │ "tester" │     + MessageQueue 收件箱
   │ inbox   │ │ inbox    │     + 受限 ToolRegistry
   │ Chat    │ │ Chat     │
   └─────────┘ └──────────┘
```

**核心机制：**
- 每个 teammate 是一个**持久运行的 Chat 实例**，通过 MessageQueue 驱动（阻塞等待消息 → 处理 → 回复 → 继续等待）
- **共享 TeamTaskList** 供所有成员读写任务状态
- **消息路由** 通过 TeamManager 统一分发：leader 通过事件总线接收，teammate 通过 inbox 接收

## 新建文件（11 个）

### Phase 1: 核心数据结构

**1. `src/team/team-types.ts`** — 所有接口定义
- `TeamInfo`（teamId, name, members）
- `TeamMember`（name, role, status, isLeader）
- `TeamTask`（id, subject, status, owner, blocks/blockedBy）
- `TeamMessage`（id, type, from, to, content）
- `TaskStatus`: `"pending" | "in_progress" | "completed"`
- `MessageType`: `"message" | "broadcast" | "shutdown_request" | "shutdown_response"`

**2. `src/team/team-task-list.ts`** — 共享任务列表
- `TeamTaskList` 类：内存存储，自增 ID
- CRUD 方法：`create()`, `get()`, `list()`, `update()`, `delete()`
- `listAvailable()`: 筛选可认领任务（pending + 无 owner + 无未完成阻塞）
- `update()` 自动维护 blocks/blockedBy 双向引用

**3. `src/team/message-queue.ts`** — 异步消息队列
- `MessageQueue` 类：支持阻塞式 `take()`（Promise）和非阻塞 `drainAll()`
- `push()` 入队时唤醒等待中的消费者
- `close()` 关闭队列，所有等待者收到 `null`

### Phase 2: 核心管理器

**4. `src/team/team-manager.ts`** — 中央协调器（最复杂的新文件）
- `TeamManager extends EventEmitter<TeamEventMap>`
- 团队管理：`createTeam()`, `getActiveTeam()`, `deleteTeam()`
- 成员管理：`spawnTeammate()` — 构建受限 ToolRegistry → 创建 Chat 实例 → 启动消息循环
- 消息路由：`routeMessage()` — 根据 `to` 字段分发到 inbox 或事件总线
- Teammate 消息循环：`startTeammateLoop()` — 从 inbox 阻塞取消息 → `chat.send()` → 回复 → 循环
- 生命周期：`requestShutdown()`, `shutdownAllTeammates()`

关键设计：teammate 的 ToolRegistry 中会注册 `team_task_list`、`team_task_update`、`team_send_message`（但**不包含** `team_create`、`spawn_teammate`），且 `team_send_message` 的 `senderName` 设置为该 teammate 的名称。

### Phase 3: 7 个 Tool 实现

所有工具遵循现有 `Tool` 接口（`definition` + `execute()` + `displayArgs()`）：

| # | 文件 | 工具名 | 可用者 | 说明 |
|---|------|--------|--------|------|
| 5 | `src/tools/team-create-tool.ts` | `team_create` | Leader | 创建团队 |
| 6 | `src/tools/spawn-teammate-tool.ts` | `spawn_teammate` | Leader | 派生 teammate |
| 7 | `src/tools/team-task-create-tool.ts` | `team_task_create` | 全部 | 创建任务 |
| 8 | `src/tools/team-task-list-tool.ts` | `team_task_list` | 全部 | 列出任务 |
| 9 | `src/tools/team-task-update-tool.ts` | `team_task_update` | 全部 | 更新任务状态/分配 |
| 10 | `src/tools/team-send-message-tool.ts` | `team_send_message` | 全部 | 发送消息（DM/广播）|
| 11 | `src/tools/team-shutdown-tool.ts` | `team_shutdown` | Leader | 关闭成员/团队 |

## 修改文件（4 个）

**12. `src/chat-events.ts`** — 新增 2 个事件类型
- `teammate_message: [TeammateMessageEvent]` — teammate 发给 leader 的消息
- `teammate_status_changed: [TeammateStatusEvent]` — 成员状态变更

**13. `src/tui/types.ts`** — 扩展
- `AppContext` 增加 `teamManager: TeamManager`
- `MessageType` 增加 `"teammate_message"`

**14. `src/tui/use-chat.ts`** — 处理 teammate 消息事件
- 监听 `teammate_message` 事件
- 若模型空闲：立即作为 system 消息注入对话（复用 `doSend()` 模式）
- 若模型忙碌：加入待处理队列，在当前轮次结束后 drain（复用 `pendingNotifyRef` 模式）

**15. `src/tui/index.tsx`** — 主入口接线
- 创建 `TeamManager` 实例
- 注册 7 个 team 工具到主 ToolRegistry
- 桥接 TeamManager 事件到 ChatEventBus
- 扩展 `AppContext`
- cleanup 时关闭所有团队

## 典型工作流

```
用户: "帮我重构 src/utils/ 目录，前端和测试分两个人做"

LLM → team_create(name: "refactor-utils")
LLM → team_task_create(subject: "重构 utils 工具函数", owner: "dev")
LLM → team_task_create(subject: "编写单元测试", blockedBy: "1", owner: "tester")
LLM → spawn_teammate(name: "dev", system_prompt: "你是前端开发专家...")
LLM → spawn_teammate(name: "tester", system_prompt: "你是测试工程师...")
LLM → team_send_message(recipient: "dev", content: "请开始重构 src/utils/...")

[dev 收到消息 → chat.send() → 使用 read_file/write_file 等工具完成重构]
[dev 完成后 → team_task_update(task_id: "1", status: "completed")]
[dev → team_send_message(to: "leader", content: "重构完成")]

[leader 收到消息 → 自动注入对话]
LLM → team_send_message(recipient: "tester", content: "dev 已完成重构，请开始测试")

[tester 工作...]
[完成后...]

LLM → team_shutdown(target: "all")
```

## 验证方式

1. **类型检查**: `npx tsc --noEmit` 通过
2. **启动测试**: `npm start` 正常启动，新工具出现在工具列表
3. **功能测试**: 在 CLI 中执行以下对话：
   - 请求创建团队 → 确认 `team_create` 工具被调用
   - 请求创建任务 → 确认任务列表正确
   - 请求派生 teammate → 确认成员创建成功
   - 发送消息给 teammate → 确认消息送达并收到回复
   - 关闭团队 → 确认清理完成
4. **隔离性测试**: 确认 teammate 无法调用 `team_create` 或 `spawn_teammate`
5. **并发测试**: 多个 teammate 同时更新任务列表，确认无数据错乱

## 实现顺序

1. `src/team/team-types.ts`
2. `src/team/team-task-list.ts`
3. `src/team/message-queue.ts`
4. `src/team/team-manager.ts`
5. `src/tools/team-create-tool.ts`
6. `src/tools/spawn-teammate-tool.ts`
7. `src/tools/team-task-create-tool.ts`
8. `src/tools/team-task-list-tool.ts`
9. `src/tools/team-task-update-tool.ts`
10. `src/tools/team-send-message-tool.ts`
11. `src/tools/team-shutdown-tool.ts`
12. `src/chat-events.ts`（修改）
13. `src/tui/types.ts`（修改）
14. `src/tui/use-chat.ts`（修改）
15. `src/tui/index.tsx`（修改）
16. 类型检查 + 手动测试
