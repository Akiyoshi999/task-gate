/**
 * presentation/tasks.ts のテスト。
 *
 * HTTP レベルで振る舞いを検証する（ステータスコード・レスポンスボディ）。
 * DB・認証には接触せず、フェイクサービスと mock セッション変数を差し込む。
 */
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { TaskService } from "../../application/task-service.js";
import type { AuthVariables } from "../../middleware/auth-required.js";
import { createTasksRoute } from "../tasks.js";

/** テスト用のフェイクタスクサービス */
function createFakeTaskService(
  overrides: Partial<TaskService> = {},
): TaskService {
  return {
    listTasks: async () => [],
    createTask: async () => ({
      ok: true,
      task: {
        id: "task-1",
        title: "テスト",
        description: "説明",
        status: "draft",
        createdByUserId: "user-1",
        createdAt: new Date("2026-01-01"),
      },
    }),
    ...overrides,
  };
}

/**
 * テスト用 Hono アプリを組み立てる。
 * authRequired の代わりに userId を context 変数に直接セットするミドルウェアを使う。
 */
function buildApp(service: TaskService, userId = "user-1") {
  const app = new Hono<{ Variables: AuthVariables }>();

  // テスト専用: 認証済みユーザーとして振る舞うミドルウェア
  app.use("*", (c, next) => {
    c.set("userId", userId);
    c.set("userRole", "member");
    return next();
  });

  app.route("/tasks", createTasksRoute(service));
  return app;
}

describe("GET /tasks", () => {
  it("タスク一覧を返す", async () => {
    // Arrange
    const service = createFakeTaskService({
      listTasks: async () => [
        {
          id: "task-1",
          title: "タスクA",
          description: "説明A",
          status: "draft",
          createdByUserId: "user-1",
          createdAt: new Date("2026-01-01"),
        },
      ],
    });
    const app = buildApp(service);

    // Act
    const res = await app.request("/tasks");

    // Assert
    expect(res.status).toBe(200);
    const body = (await res.json()) as { title: string }[];
    expect(body).toHaveLength(1);
    expect(body[0].title).toBe("タスクA");
  });

  it("タスクが存在しないとき空配列を返す", async () => {
    // Arrange
    const app = buildApp(createFakeTaskService());

    // Act
    const res = await app.request("/tasks");

    // Assert
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual([]);
  });
});

describe("POST /tasks", () => {
  it("正常なリクエストでタスクを作成し 201 を返す", async () => {
    // Arrange
    const app = buildApp(createFakeTaskService());

    // Act: openapi.yaml の CreateTaskRequest 通り title と description のみ送る
    const res = await app.request("/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "新しいタスク", description: "説明文" }),
    });

    // Assert
    expect(res.status).toBe(201);
    const body = (await res.json()) as { title: string };
    expect(body.title).toBe("テスト"); // フェイクサービスが返す値
  });

  it("タイトルなしのリクエストで 400 を返す", async () => {
    // Arrange: バリデーションエラーを返すフェイク
    const service = createFakeTaskService({
      createTask: async () => ({
        ok: false,
        error: "タイトルは1文字以上必要です",
      }),
    });
    const app = buildApp(service);

    // Act: Zod の min(1) に引っかかる空文字
    const res = await app.request("/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "", description: "説明文" }),
    });

    // Assert
    expect(res.status).toBe(400);
  });

  it("リクエストボディが不正なとき 400 を返す", async () => {
    // Arrange
    const app = buildApp(createFakeTaskService());

    // Act: title フィールドが欠けている
    const res = await app.request("/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "説明のみ" }),
    });

    // Assert
    expect(res.status).toBe(400);
  });
});
