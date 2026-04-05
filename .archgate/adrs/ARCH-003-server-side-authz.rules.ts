/// <reference path="../rules.d.ts" />
export default {
  rules: {
    "auth-middleware-must-exist": {
      description:
        "apps/api/src/middleware/auth-required.ts が存在しなければならない。" +
        "ルートへの適用確認は E2E テストが担う。",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob("apps/api/src/middleware/auth-required.ts");
        if (files.length === 0) {
          ctx.report.violation({
            file: "apps/api/src/middleware/auth-required.ts",
            line: 1,
            message:
              "認証ミドルウェアが存在しません。" +
              "注意: このルールは存在確認のみ。実際の適用確認は E2E テスト (tests/e2e/) が担います。",
          });
        }
      },
    },
  },
} satisfies RuleSet;
