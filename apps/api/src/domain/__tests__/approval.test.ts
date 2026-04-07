import { describe, expect, it } from "vitest";
import { isPending } from "../approval.js";

describe("isPending", () => {
  it("pending のとき true を返す", () => {
    expect(isPending("pending")).toBe(true);
  });

  it("approved のとき false を返す", () => {
    expect(isPending("approved")).toBe(false);
  });

  it("rejected のとき false を返す", () => {
    expect(isPending("rejected")).toBe(false);
  });
});
