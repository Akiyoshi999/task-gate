/**
 * 承認依頼のステータス定義。
 * OpenAPI の ApprovalStatus スキーマと一致させる。
 */
export const APPROVAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

/**
 * 承認依頼がまだ決定待ちか判定する。
 * pending 以外 (approved / rejected) はすでに決定済みとして再決定を拒否する。
 *
 * 将来 "expired" などのステータスが追加された場合も、
 * この関数だけ修正すれば呼び出し側に変更は不要になる。
 */
export function isPending(status: ApprovalStatus): boolean {
  return status === "pending";
}
