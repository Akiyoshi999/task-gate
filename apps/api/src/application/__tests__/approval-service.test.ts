import { describe, expect, it } from "vitest";
import { createApprovalService } from "../approval-service.js";
import {
  createFakeApprovalRepository,
  createFakeTaskRepository,
} from "./fakes.js";

/** テスト共通のタスク初期データ */
const draftTask = {
  id: "task-1",
  title: "テストタスク",
  description: "説明",
  status: "draft" as const,
  createdByUserId: "user-1",
  createdAt: new Date("2026-01-01"),
};

const pendingTask = {
  ...draftTask,
  id: "task-2",
  status: "pending_approval" as const,
};

describe("requestApproval", () => {
  it("draft タスクに承認依頼を作成できる", async () => {
    // Arrange: draft のタスクが 1 件あるリポジトリ
    const taskRepo = createFakeTaskRepository([draftTask]);
    const approvalRepo = createFakeApprovalRepository();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.requestApproval(
      "task-1",
      "user-1",
      "approver-1",
      null,
    );

    // Assert: 成功し、承認依頼が返る
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.approval.taskId).toBe("task-1");
      expect(result.approval.status).toBe("pending");
    }
  });

  it("承認依頼後にタスクのステータスが pending_approval になる", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository([draftTask]);
    const approvalRepo = createFakeApprovalRepository();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    await service.requestApproval("task-1", "user-1", "approver-1", null);

    // Assert: タスクのステータス変化を観察可能な振る舞いとして検証
    const task = await taskRepo.findById("task-1");
    expect(task?.status).toBe("pending_approval");
  });

  it("存在しないタスクへの承認依頼は 404 エラーを返す", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository(); // 空
    const approvalRepo = createFakeApprovalRepository();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.requestApproval(
      "non-existent",
      "user-1",
      "approver-1",
      null,
    );

    // Assert
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(404);
    }
  });

  it("すでに pending_approval のタスクには再度承認依頼できない", async () => {
    // Arrange: すでに pending_approval のタスク
    const taskRepo = createFakeTaskRepository([pendingTask]);
    const approvalRepo = createFakeApprovalRepository();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.requestApproval(
      "task-2",
      "user-1",
      "approver-1",
      null,
    );

    // Assert
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
    }
  });
});

describe("decideApproval", () => {
  /** pending の承認依頼を持つ初期状態を組み立てるヘルパー */
  function setupWithPendingApproval() {
    const taskRepo = createFakeTaskRepository([pendingTask]);
    const approvalRepo = createFakeApprovalRepository([
      {
        id: "approval-1",
        taskId: "task-2",
        requestedByUserId: "user-1",
        approverUserId: "approver-1",
        status: "pending",
        comment: null,
        createdAt: new Date("2026-01-01"),
        decidedAt: null,
      },
    ]);
    return { taskRepo, approvalRepo };
  }

  it("approver ロールのユーザーは承認できる", async () => {
    // Arrange
    const { taskRepo, approvalRepo } = setupWithPendingApproval();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.decideApproval(
      "approval-1",
      "approved",
      null,
      "approver",
    );

    // Assert
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.approval.status).toBe("approved");
    }
  });

  it("承認後にタスクのステータスが approved になる", async () => {
    // Arrange
    const { taskRepo, approvalRepo } = setupWithPendingApproval();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    await service.decideApproval("approval-1", "approved", null, "approver");

    // Assert
    const task = await taskRepo.findById("task-2");
    expect(task?.status).toBe("approved");
  });

  it("approver ロールのユーザーは却下できる", async () => {
    // Arrange
    const { taskRepo, approvalRepo } = setupWithPendingApproval();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.decideApproval(
      "approval-1",
      "rejected",
      "理由あり",
      "approver",
    );

    // Assert
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.approval.status).toBe("rejected");
    }
  });

  it("member ロールのユーザーは承認できない（403）", async () => {
    // Arrange
    const { taskRepo, approvalRepo } = setupWithPendingApproval();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.decideApproval(
      "approval-1",
      "approved",
      null,
      "member",
    );

    // Assert
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(403);
    }
  });

  it("すでに決定済みの承認依頼は再決定できない（400）", async () => {
    // Arrange: すでに approved の承認依頼
    const taskRepo = createFakeTaskRepository([pendingTask]);
    const approvalRepo = createFakeApprovalRepository([
      {
        id: "approval-already",
        taskId: "task-2",
        requestedByUserId: "user-1",
        approverUserId: "approver-1",
        status: "approved", // 決定済み
        comment: null,
        createdAt: new Date("2026-01-01"),
        decidedAt: new Date("2026-01-02"),
      },
    ]);
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.decideApproval(
      "approval-already",
      "rejected",
      null,
      "approver",
    );

    // Assert
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
    }
  });

  it("存在しない承認依頼への決定は 404 エラーを返す", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository();
    const approvalRepo = createFakeApprovalRepository();
    const service = createApprovalService(taskRepo, approvalRepo);

    // Act
    const result = await service.decideApproval(
      "non-existent",
      "approved",
      null,
      "approver",
    );

    // Assert
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(404);
    }
  });
});
