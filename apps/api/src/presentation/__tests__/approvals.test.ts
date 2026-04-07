/**
 * presentation/approvals.ts のテスト。
 *
 * HTTP レベルで振る舞いを検証する（ステータスコード・レスポンスボディ）。
 * フェイクサービスと mock セッション変数を差し込む。
 *
 * openapi.yaml 準拠のリクエストボディを使用（ARCH-004）：
 * - POST /approvals: { taskId, approverUserId, comment? }
 * - POST /approvals/:id/decision: { decision, comment? }
 * requestedByUserId / actorRole はセッション（context 変数）から取得する。
 */
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { ApprovalService } from "../../application/approval-service.js";
import type { AuthVariables } from "../../middleware/auth-required.js";
import { createApprovalsRoute } from "../approvals.js";

const baseApproval = {
  id: "approval-1",
  taskId: "task-1",
  requestedByUserId: "user-1",
  approverUserId: "approver-1",
  status: "pending" as const,
  comment: null,
  createdAt: new Date("2026-01-01"),
  decidedAt: null,
};

/** テスト用のフェイク承認サービス */
function createFakeApprovalService(
  overrides: Partial<ApprovalService> = {},
): ApprovalService {
  return {
    requestApproval: async () => ({ ok: true, approval: baseApproval }),
    decideApproval: async () => ({
      ok: true,
      approval: { ...baseApproval, status: "approved", decidedAt: new Date() },
    }),
    ...overrides,
  };
}

/**
 * テスト用 Hono アプリを組み立てる。
 * role を指定することで異なるロールのユーザーをシミュレートできる。
 */
function buildApp(
  service: ApprovalService,
  { userId = "user-1", userRole = "member" } = {},
) {
  const app = new Hono<{ Variables: AuthVariables }>();

  // テスト専用: 認証済みユーザーとして振る舞うミドルウェア
  app.use("*", (c, next) => {
    c.set("userId", userId);
    c.set("userRole", userRole);
    return next();
  });

  app.route("/approvals", createApprovalsRoute(service));
  return app;
}

describe("POST /approvals", () => {
  it("正常なリクエストで承認依頼を作成し 201 を返す", async () => {
    // Arrange
    const app = buildApp(createFakeApprovalService(), { userId: "user-1" });

    // Act: openapi.yaml の RequestApprovalRequest 通り（requestedByUserId は不要）
    const res = await app.request("/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: "task-1", approverUserId: "approver-1" }),
    });

    // Assert
    expect(res.status).toBe(201);
    const body = (await res.json()) as { taskId: string; status: string };
    expect(body.taskId).toBe("task-1");
    expect(body.status).toBe("pending");
  });

  it("リクエストボディが不正なとき 400 を返す", async () => {
    // Arrange
    const app = buildApp(createFakeApprovalService());

    // Act: taskId が欠けている
    const res = await app.request("/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approverUserId: "approver-1" }),
    });

    // Assert
    expect(res.status).toBe(400);
  });

  it("タスクが存在しないとき 404 を返す", async () => {
    // Arrange
    const service = createFakeApprovalService({
      requestApproval: async () => ({
        ok: false,
        error: "タスクが見つかりません",
        status: 404,
      }),
    });
    const app = buildApp(service);

    // Act
    const res = await app.request("/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taskId: "non-existent",
        approverUserId: "approver-1",
      }),
    });

    // Assert
    expect(res.status).toBe(404);
  });

  it("タスクのステータスが不正なとき 400 を返す", async () => {
    // Arrange
    const service = createFakeApprovalService({
      requestApproval: async () => ({
        ok: false,
        error: "現在のステータスから承認依頼を作成できません",
        status: 400,
      }),
    });
    const app = buildApp(service);

    // Act
    const res = await app.request("/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: "task-1", approverUserId: "approver-1" }),
    });

    // Assert
    expect(res.status).toBe(400);
  });
});

describe("POST /approvals/:id/decision", () => {
  it("approver ロールのユーザーが承認すると 200 を返す", async () => {
    // Arrange
    const app = buildApp(createFakeApprovalService(), { userRole: "approver" });

    // Act: openapi.yaml の DecideApprovalRequest 通り（actorRole は不要）
    const res = await app.request("/approvals/approval-1/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "approved" }),
    });

    // Assert
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe("approved");
  });

  it("member ロールのユーザーのとき 403 を返す", async () => {
    // Arrange: member ロールの場合にサービスが 403 を返す
    const service = createFakeApprovalService({
      decideApproval: async () => ({
        ok: false,
        error: "承認・却下の権限がありません",
        status: 403,
      }),
    });
    const app = buildApp(service, { userRole: "member" });

    // Act
    const res = await app.request("/approvals/approval-1/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "approved" }),
    });

    // Assert
    expect(res.status).toBe(403);
  });

  it("リクエストボディが不正なとき 400 を返す", async () => {
    // Arrange
    const app = buildApp(createFakeApprovalService(), { userRole: "approver" });

    // Act: decision が欠けている
    const res = await app.request("/approvals/approval-1/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comment: "コメントのみ" }),
    });

    // Assert
    expect(res.status).toBe(400);
  });
});
