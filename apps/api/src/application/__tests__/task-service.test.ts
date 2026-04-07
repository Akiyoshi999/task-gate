import { describe, expect, it } from "vitest";
import { createTaskService } from "../task-service.js";
import { createFakeTaskRepository } from "./fakes.js";

describe("createTask", () => {
  it("正常なタイトルと説明でタスクを作成できる", async () => {
    // Arrange: 空のフェイクリポジトリとサービスを準備
    const taskRepo = createFakeTaskRepository();
    const service = createTaskService(taskRepo);

    // Act: タスクを作成する
    const result = await service.createTask("テストタスク", "説明文", "user-1");

    // Assert: 成功し、タスクが返る
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.task.title).toBe("テストタスク");
      expect(result.task.status).toBe("draft");
    }
  });

  it("タイトルが空のときエラーを返す", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository();
    const service = createTaskService(taskRepo);

    // Act
    const result = await service.createTask("", "説明文", "user-1");

    // Assert
    expect(result.ok).toBe(false);
  });

  it("説明が空のときエラーを返す", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository();
    const service = createTaskService(taskRepo);

    // Act
    const result = await service.createTask("タイトル", "", "user-1");

    // Assert
    expect(result.ok).toBe(false);
  });

  it("タスクはリポジトリに保存される", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository();
    const service = createTaskService(taskRepo);

    // Act
    await service.createTask("保存確認", "説明", "user-1");

    // Assert: リポジトリを通じて取得できる（観察可能な振る舞いを検証）
    const tasks = await service.listTasks();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe("保存確認");
  });
});

describe("listTasks", () => {
  it("タスクが存在しないとき空配列を返す", async () => {
    // Arrange
    const taskRepo = createFakeTaskRepository();
    const service = createTaskService(taskRepo);

    // Act
    const tasks = await service.listTasks();

    // Assert
    expect(tasks).toEqual([]);
  });

  it("作成済みのタスクを一覧で取得できる", async () => {
    // Arrange: タスクを 2 件あらかじめ用意したフェイクリポジトリ
    const taskRepo = createFakeTaskRepository([
      {
        id: "task-1",
        title: "タスクA",
        description: "説明A",
        status: "draft",
        createdByUserId: "user-1",
        createdAt: new Date("2026-01-01"),
      },
      {
        id: "task-2",
        title: "タスクB",
        description: "説明B",
        status: "draft",
        createdByUserId: "user-1",
        createdAt: new Date("2026-01-02"),
      },
    ]);
    const service = createTaskService(taskRepo);

    // Act
    const tasks = await service.listTasks();

    // Assert: 作成日時の昇順で返る
    expect(tasks).toHaveLength(2);
    expect(tasks[0].title).toBe("タスクA");
    expect(tasks[1].title).toBe("タスクB");
  });
});
