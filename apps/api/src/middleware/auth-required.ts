import { createMiddleware } from "hono/factory";
import { auth } from "../auth.js";

/**
 * authRequired を通過したルートで利用できる context 変数の型。
 * c.get("userId") / c.get("userRole") でアクセスする。
 */
export type AuthVariables = {
  userId: string;
  userRole: string;
};

/**
 * Better Auth のセッション確認を共通化する認証ミドルウェア。
 * 未認証リクエストは 401 で遮断し、認証済みのみ後続ハンドラーへ進める。
 * セッションのユーザー情報（id / role）を context 変数に格納する。
 */
export const authRequired = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });

    if (!session) {
      return c.json({ message: "Unauthorized" }, 401);
    }

    // 後続ハンドラーが c.get("userId") / c.get("userRole") で参照できるようにする
    c.set("userId", session.user.id);
    c.set("userRole", (session.user as { role?: string }).role ?? "member");

    await next();
  },
);
