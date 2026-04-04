/**
 * タスクのステータス定義。
 * OpenAPI の TaskStatus スキーマと一致させる。
 */
export const TASK_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/**
 * タスクタイトルのバリデーション。
 * OpenAPI スキーマ (minLength: 1, maxLength: 120) を BE 側でも強制する。
 */
export function validateTaskTitle(title: string): string | null {
  if (title.trim().length === 0) return "タイトルは1文字以上必要です";
  if (title.length > 120) return "タイトルは120文字以内にしてください";
  return null;
}

/**
 * タスク説明のバリデーション。
 */
export function validateTaskDescription(description: string): string | null {
  if (description.trim().length === 0) return "説明は1文字以上必要です";
  if (description.length > 2000) return "説明は2000文字以内にしてください";
  return null;
}

/**
 * 許可されたステータス遷移マップ。
 * キー: 現在のステータス / 値: 遷移可能な次のステータスの配列
 */
const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  draft: ["pending_approval"],
  pending_approval: ["approved", "rejected"],
  approved: [],
  rejected: [],
};

/**
 * ステータス遷移が許可されているか判定する。
 * draft → approved のような「承認依頼を飛ばした遷移」を防ぐ。
 *
 * Array.includes() は配列に要素が含まれるか boolean で返す。
 * 例: ["pending_approval"].includes("pending_approval") → true
 */
export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}
