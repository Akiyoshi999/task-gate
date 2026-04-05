# pre-commit hook 設定計画 (v5)

## 対象プロジェクト

- pnpm monorepo (Next.js + Hono + TypeScript)
- Node.js v24.14.1
- 既存ツール: biome 2.x, oxlint, archgate 0.27.0, @typescript/native-preview (tsgo)

## hook ツール

**lefthook** を使用

## 型チェックの前提条件

`turbo run build` を pre-commit に載せるには、まず型チェックが green である必要がある。
現状の repo では各パッケージの tsconfig.json が `@task-gate/config` を extends しているが、
各 package.json に devDependency が記載されていないため pnpm リンクが生成されない。

**事前作業:** `apps/api`、`packages/db`、`packages/api-client` の package.json に
`"@task-gate/config": "workspace:*"` を追加し `pnpm install` → `turbo run build` が green になることを確認する。

## ARCH-003 の設計見直し（4回のレビューを経た結論）

**問題:** regex ベースの archgate ルールでは「全ルートが認証ミドルウェアを適用している」ことを保証できない。

- `content.includes("authRequired")` → コメント・未使用 import で突破可能
- `/.use\(authRequired/` → 1箇所でも呼べば全ルートが通過、コメントでも突破可能
- ハンドラ単位での順序検査 → 正規表現はネスト・分岐・複数ハンドラに対応できない

**結論: 保証の役割を分割する**

| 保証レベル | 手段 | 何を確認するか |
|---|---|---|
| 構造の存在 | archgate | `middleware/auth-required.ts` が削除されていないか |
| 実際の動作 | Playwright E2E | 未認証リクエストが 401 を返すか（これが本物の保証） |
| コードレビュー | PR レビュー | 各ルートにミドルウェアが適用されているか |

ADR 本文にもこの制約と保証の責務分担を明記する。

## pre-commit チェック構成（最終）

| 順 | コマンド | 対象 | 目的 |
|---|---|---|---|
| 1 | `pnpm exec biome check {staged_files}` | staged ファイルのみ | フォーマット + lint |
| 2 | `pnpm exec oxlint {staged_files}` | staged ファイルのみ | ADR ARCH-001/002 チェック |
| 3 | `pnpm turbo run build --affected` | 変更パッケージのみ | 型チェック（前提条件要） |
| 4 | `pnpm exec archgate check --staged` | staged ファイルのみ | ADR ARCH-003/004 チェック |

## lefthook.yml

```yaml
pre-commit:
  parallel: false
  commands:
    biome:
      glob: "*.{ts,tsx,js,jsx}"
      run: pnpm exec biome check {staged_files}
    oxlint:
      glob: "*.{ts,tsx,js,jsx}"
      run: pnpm exec oxlint {staged_files}
    type-check:
      run: pnpm turbo run build --affected
    archgate:
      run: pnpm exec archgate check --staged
```

## ARCH-003 .rules.ts（構造の存在確認のみ）

```ts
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
```

## 実装順序

1. `@task-gate/config` を各パッケージの devDependencies に追加して `pnpm install`
2. `turbo run build` が green になることを確認
3. `apps/api/src/middleware/auth-required.ts` を作成
4. ARCH-003 ADR 本文に「E2E が実際の保証を担う」旨を明記
5. `ARCH-003-server-side-authz.rules.ts` を存在確認のみに更新
6. lefthook をインストールして `lefthook.yml` を作成
7. `git commit` で pre-commit hook の動作確認

※ ARCH-003 の動作保証 (未認証→401) は E2E テスト実装時（別工程）に追加する

## Codex レビュー状況

- v1 → v2: 3つの致命的指摘を対応
- v2 → v3: 2つの致命的指摘を対応（tsgo → turbo、ARCH-003 → ミドルウェア強制）
- v3 → v4: 2つの致命的指摘を対応（turbo の前提条件明記、ARCH-003 → .use 適用検査）
- v4 → v5: 1つの致命的指摘を対応（ARCH-003 の限界を認め保証を E2E に委譲、ADR に明記）
- v5 確定: E2E 未実装は別工程として切り出し、プランとしては承認済み ✅
