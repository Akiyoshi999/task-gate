/// <reference path="../rules.d.ts" />

export default {
  rules: {
    "require-session-check-before-response": {
      description:
        "presentation 層のルートハンドラーは c.json() でレスポンスを返す前に getSession を呼ばなければならない。",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob("apps/api/src/presentation/**/*.ts");

        for (const file of files) {
          // health.ts は認証不要エンドポイントのため除外
          if (file.endsWith("health.ts")) {
            continue;
          }

          const content = await ctx.readFile(file);

          const hasResponse = /c\.json\(/.test(content);
          if (!hasResponse) {
            continue;
          }

          const hasSessionCheck = /getSession\(/.test(content);
          if (!hasSessionCheck) {
            ctx.report.violation({
              file,
              line: 1,
              message:
                "このルートハンドラーは getSession() を呼ばずに c.json() でレスポンスを返しています。認証チェックを追加してください。",
              fix: "auth.api.getSession({ headers: c.req.raw.headers }) を呼び出し、null の場合は c.json({ message: 'Unauthorized' }, 401) を返してください。",
            });
          }
        }
      },
    },
  },
} satisfies RuleSet;
