import { CreateTaskBody } from "@task-gate/api-client/zod";
import { Hono } from "hono";
import type { TaskService } from "../application/task-service.js";
import type { AuthVariables } from "../middleware/auth-required.js";

export function createTasksRoute(taskService: TaskService) {
  const app = new Hono<{ Variables: AuthVariables }>();

  /** タスク一覧取得 */
  app.get("/", async (c) => {
    const tasks = await taskService.listTasks();
    return c.json(tasks);
  });

  /** タスク作成 */
  app.post("/", async (c) => {
    // openapi.yaml の CreateTaskRequest スキーマから生成した Zod で検証（ARCH-004）
    const parsed = CreateTaskBody.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json({ message: "リクエストが不正です" }, 400);
    }

    // createdByUserId はリクエストボディではなく authRequired が格納したセッション情報から取得
    const createdByUserId = c.get("userId");
    const { title, description } = parsed.data;
    const result = await taskService.createTask(
      title,
      description,
      createdByUserId,
    );

    if (!result.ok) {
      return c.json({ message: result.error }, 400);
    }

    return c.json(result.task, 201);
  });

  return app;
}
