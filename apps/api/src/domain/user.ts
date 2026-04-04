/**
 * ユーザーロールの定義。
 * OpenAPI の UserRole スキーマと一致させる。
 */
export const USER_ROLES = ["member", "approver", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * 文字列を UserRole に変換する。
 * DB から取得した値の型を安全に絞り込むために使う。
 */
export function parseUserRole(value: string | null | undefined): UserRole {
  if (value === "approver" || value === "admin") return value;
  return "member";
}

/**
 * 承認・却下を行える権限を持つか判定する。
 * approver と admin だけが承認アクションを実行できる。
 */
export function canDecideApproval(role: UserRole): boolean {
  return role === "approver" || role === "admin";
}

/**
 * タスクを作成できる権限を持つか判定する。
 * 全ロールが作成可能。
 */
export function canCreateTask(_role: UserRole): boolean {
  return true;
}
