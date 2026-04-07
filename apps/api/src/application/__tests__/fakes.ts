/**
 * テスト用のインメモリ偽リポジトリ。
 *
 * 本物のリポジトリは DB（PostgreSQL）を使うが、
 * ここでは Map を使ってメモリ上でデータを管理する。
 * TaskRepository / ApprovalRepository と同じ「型」を満たすため、
 * TaskService / ApprovalService はそのまま差し替えて使える。
 */
import type { ApprovalRepository } from "../../infrastructure/approval-repository.js";
import type { TaskRepository } from "../../infrastructure/task-repository.js";

// リポジトリが返すレコードの型を推論で取得する
type Task = Awaited<ReturnType<TaskRepository["findById"]>>;
type Approval = Awaited<ReturnType<ApprovalRepository["findById"]>>;

/** タスクのインメモリ偽リポジトリ */
export function createFakeTaskRepository(
  initial: NonNullable<Task>[] = [],
): TaskRepository {
  // Map<id, タスク> でデータを保持する
  const store = new Map<string, NonNullable<Task>>(
    initial.map((t) => [t.id, t]),
  );

  return {
    async findAll() {
      return [...store.values()].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      );
    },

    async findById(id) {
      return store.get(id) ?? null;
    },

    async create(data) {
      const task = {
        id: crypto.randomUUID(),
        title: data.title,
        description: data.description,
        status: "draft" as const,
        createdByUserId: data.createdByUserId,
        createdAt: new Date(),
      };
      store.set(task.id, task);
      return task;
    },

    async updateStatus(id, status) {
      const task = store.get(id);
      if (!task) return null;
      const updated = { ...task, status };
      store.set(id, updated);
      return updated;
    },
  };
}

/** 承認依頼のインメモリ偽リポジトリ */
export function createFakeApprovalRepository(
  initial: NonNullable<Approval>[] = [],
): ApprovalRepository {
  const store = new Map<string, NonNullable<Approval>>(
    initial.map((a) => [a.id, a]),
  );

  return {
    async findById(id) {
      return store.get(id) ?? null;
    },

    async findByTaskId(taskId) {
      return [...store.values()].filter((a) => a.taskId === taskId);
    },

    async create(data) {
      const approval = {
        id: crypto.randomUUID(),
        taskId: data.taskId,
        requestedByUserId: data.requestedByUserId,
        approverUserId: data.approverUserId,
        status: "pending" as const,
        comment: data.comment ?? null,
        createdAt: new Date(),
        decidedAt: null,
      };
      store.set(approval.id, approval);
      return approval;
    },

    async decide(id, decision, comment) {
      const approval = store.get(id);
      if (!approval) return null;
      const updated = {
        ...approval,
        status: decision,
        comment,
        decidedAt: new Date(),
      };
      store.set(id, updated);
      return updated;
    },
  };
}
