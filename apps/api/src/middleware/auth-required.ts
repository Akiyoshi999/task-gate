import { createMiddleware } from "hono/factory";
import { auth } from "../auth.js";

/**
 * Better Auth のセッション確認を共通化する認証ミドルウェア。
 * 未認証リクエストは 401 で遮断し、認証済みのみ後続ハンドラーへ進める。
 */
export const authRequired = createMiddleware(async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json({ message: "Unauthorized" }, 401);
  }

  await next();
});
