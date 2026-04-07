import { defineConfig } from "orval";

export default defineConfig({
  // apps/web 向け: フェッチ関数 + TypeScript 型を生成
  taskGate: {
    input: {
      target: "../openapi/openapi.yaml",
    },
    output: {
      mode: "single",
      target: "./src/generated/client.ts",
      schemas: "./src/generated/model",
      client: "fetch",
      clean: true,
      override: {
        mutator: {
          path: "./src/mutator.ts",
          name: "customFetch",
        },
      },
    },
  },

  // apps/api 向け: リクエストバリデーション用 Zod スキーマを生成
  // openapi.yaml が唯一の正本（ARCH-004）
  taskGateZod: {
    input: {
      target: "../openapi/openapi.yaml",
    },
    hooks: {
      afterAllFilesWrite: "pnpm exec biome check --write",
    },
    output: {
      client: "zod",
      target: "./src/generated/zod/index.ts",
      fileExtension: ".ts",
    },
  },
});
