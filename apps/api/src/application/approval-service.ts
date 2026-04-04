import { isPending } from "../domain/approval.js";
import { canTransition } from "../domain/task.js";
import { canDecideApproval, type UserRole } from "../domain/user.js";
import type { ApprovalRepository } from "../infrastructure/approval-repository.js";
import type { TaskRepository } from "../infrastructure/task-repository.js";

export function createApprovalService(
  taskRepo: TaskRepository,
  approvalRepo: ApprovalRepository,
) {
  return {
    async requestApproval(
      taskId: string,
      requestedByUserId: string,
      approverUserId: string,
      comment: string | null,
    ) {
      // タスクの存在確認
      const task = await taskRepo.findById(taskId);
      if (!task) {
        return { ok: false as const, error: "タスクが見つかりません", status: 404 };
      }

      // draft → pending_approval への遷移が許可されているか確認
      if (!canTransition(task.status, "pending_approval")) {
        return {
          ok: false as const,
          error: `現在のステータス "${task.status}" から承認依頼を作成できません`,
          status: 400,
        };
      }

      // タスクのステータスを pending_approval に更新
      await taskRepo.updateStatus(taskId, "pending_approval");

      // 承認依頼を作成
      const approval = await approvalRepo.create({
        taskId,
        requestedByUserId,
        approverUserId,
        comment,
      });

      return { ok: true as const, approval };
    },

    async decideApproval(
      approvalId: string,
      decision: "approved" | "rejected",
      comment: string | null,
      actorRole: UserRole,
    ) {
      // ロールチェック: approver / admin だけが承認・却下できる
      if (!canDecideApproval(actorRole)) {
        return {
          ok: false as const,
          error: "承認・却下の権限がありません",
          status: 403,
        };
      }

      // 承認依頼の存在確認
      const approval = await approvalRepo.findById(approvalId);
      if (!approval) {
        return { ok: false as const, error: "承認依頼が見つかりません", status: 404 };
      }

      // 二重決定を防ぐ: すでに決定済みの場合は拒否
      if (!isPending(approval.status)) {
        return {
          ok: false as const,
          error: `この承認依頼はすでに "${approval.status}" です`,
          status: 400,
        };
      }

      // 承認/却下を記録
      const updated = await approvalRepo.decide(approvalId, decision, comment);
      if (!updated) {
        return { ok: false as const, error: "更新に失敗しました", status: 500 };
      }

      // タスクのステータスを同期
      await taskRepo.updateStatus(approval.taskId, decision);

      return { ok: true as const, approval: updated };
    },
  };
}

export type ApprovalService = ReturnType<typeof createApprovalService>;
