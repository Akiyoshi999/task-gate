import { approvalRequests, type Db } from "@task-gate/db";
import { eq } from "drizzle-orm";
import type { ApprovalStatus } from "../domain/approval.js";

export type NewApprovalRequest = {
  taskId: string;
  requestedByUserId: string;
  approverUserId: string;
  comment?: string | null;
};

export function createApprovalRepository(db: Db) {
  return {
    async findById(
      id: string,
    ): Promise<typeof approvalRequests.$inferSelect | null> {
      const rows = await db
        .select()
        .from(approvalRequests)
        .where(eq(approvalRequests.id, id));
      return rows[0] ?? null;
    },

    async findByTaskId(taskId: string) {
      return db
        .select()
        .from(approvalRequests)
        .where(eq(approvalRequests.taskId, taskId));
    },

    async create(data: NewApprovalRequest) {
      const [row] = await db
        .insert(approvalRequests)
        .values({
          id: crypto.randomUUID(),
          taskId: data.taskId,
          requestedByUserId: data.requestedByUserId,
          approverUserId: data.approverUserId,
          status: "pending",
          comment: data.comment ?? null,
          createdAt: new Date(),
          decidedAt: null,
        })
        .returning();
      return row;
    },

    async decide(
      id: string,
      decision: Exclude<ApprovalStatus, "pending">,
      comment: string | null,
    ): Promise<typeof approvalRequests.$inferSelect | null> {
      const [row] = await db
        .update(approvalRequests)
        .set({
          status: decision,
          comment,
          decidedAt: new Date(),
        })
        .where(eq(approvalRequests.id, id))
        .returning();
      return row ?? null;
    },
  };
}

export type ApprovalRepository = ReturnType<typeof createApprovalRepository>;
