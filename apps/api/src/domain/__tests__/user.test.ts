import { describe, expect, it } from "vitest";
import { canCreateTask, canDecideApproval, parseUserRole } from "../user.js";

describe("canDecideApproval", () => {
  it("approver は承認判定できる", () => {
    expect(canDecideApproval("approver")).toBe(true);
  });

  it("admin は承認判定できる", () => {
    expect(canDecideApproval("admin")).toBe(true);
  });

  it("member は承認判定できない", () => {
    expect(canDecideApproval("member")).toBe(false);
  });
});

describe("canCreateTask", () => {
  it("member はタスクを作成できる", () => {
    expect(canCreateTask("member")).toBe(true);
  });

  it("approver はタスクを作成できる", () => {
    expect(canCreateTask("approver")).toBe(true);
  });

  it("admin はタスクを作成できる", () => {
    expect(canCreateTask("admin")).toBe(true);
  });
});

describe("parseUserRole", () => {
  it("'approver' を返す", () => {
    expect(parseUserRole("approver")).toBe("approver");
  });

  it("'admin' を返す", () => {
    expect(parseUserRole("admin")).toBe("admin");
  });

  it("不明な文字列は 'member' にフォールバックする", () => {
    expect(parseUserRole("unknown")).toBe("member");
  });

  it("null は 'member' にフォールバックする", () => {
    expect(parseUserRole(null)).toBe("member");
  });

  it("undefined は 'member' にフォールバックする", () => {
    expect(parseUserRole(undefined)).toBe("member");
  });
});
