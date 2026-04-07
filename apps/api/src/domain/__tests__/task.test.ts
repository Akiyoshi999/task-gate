import { describe, expect, it } from "vitest";
import {
  canTransition,
  validateTaskDescription,
  validateTaskTitle,
} from "../task.js";

describe("validateTaskTitle", () => {
  it("空文字のときエラーを返す", () => {
    expect(validateTaskTitle("")).not.toBeNull();
  });

  it("空白のみのときエラーを返す", () => {
    expect(validateTaskTitle("   ")).not.toBeNull();
  });

  it("121文字のときエラーを返す", () => {
    expect(validateTaskTitle("a".repeat(121))).not.toBeNull();
  });

  it("1文字のとき有効", () => {
    expect(validateTaskTitle("a")).toBeNull();
  });

  it("120文字のとき有効", () => {
    expect(validateTaskTitle("a".repeat(120))).toBeNull();
  });
});

describe("validateTaskDescription", () => {
  it("空文字のときエラーを返す", () => {
    expect(validateTaskDescription("")).not.toBeNull();
  });

  it("2001文字のときエラーを返す", () => {
    expect(validateTaskDescription("a".repeat(2001))).not.toBeNull();
  });

  it("1文字のとき有効", () => {
    expect(validateTaskDescription("a")).toBeNull();
  });

  it("2000文字のとき有効", () => {
    expect(validateTaskDescription("a".repeat(2000))).toBeNull();
  });
});

describe("canTransition", () => {
  it("draft から pending_approval へ遷移できる", () => {
    expect(canTransition("draft", "pending_approval")).toBe(true);
  });

  it("draft から approved へ直接遷移できない", () => {
    expect(canTransition("draft", "approved")).toBe(false);
  });

  it("pending_approval から approved へ遷移できる", () => {
    expect(canTransition("pending_approval", "approved")).toBe(true);
  });

  it("pending_approval から rejected へ遷移できる", () => {
    expect(canTransition("pending_approval", "rejected")).toBe(true);
  });

  it("approved は終端ステータスで遷移できない", () => {
    expect(canTransition("approved", "draft")).toBe(false);
    expect(canTransition("approved", "pending_approval")).toBe(false);
  });

  it("rejected は終端ステータスで遷移できない", () => {
    expect(canTransition("rejected", "draft")).toBe(false);
    expect(canTransition("rejected", "pending_approval")).toBe(false);
  });
});
