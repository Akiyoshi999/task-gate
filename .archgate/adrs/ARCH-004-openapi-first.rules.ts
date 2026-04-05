/// <reference path="../rules.d.ts" />

export default {
  rules: {
    "openapi-schema-must-exist": {
      description:
        "packages/openapi/openapi.yaml が存在しなければならない。これが API 契約の正本。",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob("packages/openapi/openapi.yaml");
        if (files.length === 0) {
          ctx.report.violation({
            file: "packages/openapi/openapi.yaml",
            line: 1,
            message:
              "packages/openapi/openapi.yaml が見つかりません。OpenAPI スキーマは API 契約の正本です。削除しないでください。",
            fix: "packages/openapi/openapi.yaml を復元してください。",
          });
        }
      },
    },

    "orval-config-must-exist": {
      description:
        "packages/api-client/orval.config.ts が存在しなければならない。削除するとコード生成フローが壊れる。",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob("packages/api-client/orval.config.ts");
        if (files.length === 0) {
          ctx.report.violation({
            file: "packages/api-client/orval.config.ts",
            line: 1,
            message:
              "packages/api-client/orval.config.ts が見つかりません。このファイルは Orval によるクライアント生成に必要です。",
            fix: "packages/api-client/orval.config.ts を復元してください。",
          });
        }
      },
    },
  },
} satisfies RuleSet;
