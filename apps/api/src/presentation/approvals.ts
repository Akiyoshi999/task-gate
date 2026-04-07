import {
  DecideApprovalBody,
  RequestApprovalBody,
} from "@task-gate/api-client/zod";
import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ApprovalService } from "../application/approval-service.js";
import { parseUserRole } from "../domain/user.js";
import type { AuthVariables } from "../middleware/auth-required.js";

export function createApprovalsRoute(approvalService: ApprovalService) {
  const app = new Hono<{ Variables: AuthVariables }>();

  /** 承認依頼作成 */
  app.post("/", async (c) => {
    // openapi.yaml の RequestApprovalRequest スキーマから生成した Zod で検証（ARCH-004）
    const parsed = RequestApprovalBody.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json({ message: "リクエストが不正です" }, 400);
    }

    // requestedByUserId はリクエストボディではなくセッションから取得
    const requestedByUserId = c.get("userId");
    const { taskId, approverUserId, comment } = parsed.data;
    const result = await approvalService.requestApproval(
      taskId,
      requestedByUserId,
      approverUserId,
      comment ?? null,
    );

    if (!result.ok) {
      return c.json(
        { message: result.error },
        result.status as ContentfulStatusCode,
      );
    }

    return c.json(result.approval, 201);
  });

  /** 承認・却下 */
  app.post("/:id/decision", async (c) => {
    // openapi.yaml の DecideApprovalRequest スキーマから生成した Zod で検証（ARCH-004）
    const parsed = DecideApprovalBody.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json({ message: "リクエストが不正です" }, 400);
    }

    // actorRole はリクエストボディではなくセッションから取得
    const actorRole = parseUserRole(c.get("userRole"));
    const approvalId = c.req.param("id");
    const { decision, comment } = parsed.data;
    const result = await approvalService.decideApproval(
      approvalId,
      decision,
      comment ?? null,
      actorRole,
    );

    if (!result.ok) {
      return c.json(
        { message: result.error },
        result.status as ContentfulStatusCode,
      );
    }

    return c.json(result.approval, 200);
  });

  return app;
}
