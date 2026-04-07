import { serve } from "@hono/node-server";
import { createDb } from "@task-gate/db";
import { Hono } from "hono";
import { createApprovalService } from "./application/approval-service.js";
import { createTaskService } from "./application/task-service.js";
import { auth } from "./auth.js";
import { createApprovalRepository } from "./infrastructure/approval-repository.js";
import { createTaskRepository } from "./infrastructure/task-repository.js";
import { authRequired } from "./middleware/auth-required.js";
import { createApprovalsRoute } from "./presentation/approvals.js";
import { healthRoute } from "./presentation/health.js";
import { createTasksRoute } from "./presentation/tasks.js";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://task_gate:task_gate@localhost:5432/task_gate";

const db = createDb(DATABASE_URL);

// リポジトリ・サービスの組み立て
const taskRepo = createTaskRepository(db);
const approvalRepo = createApprovalRepository(db);
const taskService = createTaskService(taskRepo);
const approvalService = createApprovalService(taskRepo, approvalRepo);

const app = new Hono();

// 認証不要
app.route("/", healthRoute);
app.on(["GET", "POST"], "/api/auth/**", (c) => auth.handler(c.req.raw));

// 認証必須
app.use("/tasks/*", authRequired);
app.use("/approvals/*", authRequired);
app.route("/tasks", createTasksRoute(taskService));
app.route("/approvals", createApprovalsRoute(approvalService));

const port = Number(process.env.PORT ?? 8787);
console.log(`Server running on http://localhost:${port}`);

serve({ fetch: app.fetch, port });
