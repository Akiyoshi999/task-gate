---
name: add-adr
description: >
  アーキテクチャ上の意思決定（ADR: Architecture Decision Record）を記録するSkill。
  技術選定・設計方針・制約・禁止事項など、チームで合意した決定を文書化する。
  「ADRを追加して」「この設計決定を記録して」「アーキテクチャルールを文書化したい」
  「〇〇を禁止するルールを追加して」などのユーザー要求で使用する。
  ADRファイルの作成に加え、可能であればoxlint / biome の設定ファイルにルールも追加し、
  ルールが実際に機能するかを検証するまでを一貫して行う。
---

# add-adr Skill

このSkillは、アーキテクチャ上の意思決定をADRとして記録し、
可能な限りlintルールで自動強制するところまでを担う。

ADRフォーマットのテンプレートは `format/adr-template.md` を参照すること。

## ディレクトリ構成

```
.archgate/adrs/
  ARCH-001-<slug>.md          # ADR本文
  ARCH-001-<slug>.rules.ts    # archgate ルール（必要な場合のみ）
.oxlintrc.json                # oxlint ルール
biome.json                    # biome ルール
```

## ステップ 1: 次のIDを決定する

`.archgate/adrs/` 内の既存ファイルをスキャンして、使用中の最大連番を確認する。

- ファイル名パターン: `ARCH-NNN-*.md` または `GEN-NNN-*.md`
- 通常は `ARCH-NNN` 形式を使う
- 次の番号を採番する（例: 最大が ARCH-004 なら ARCH-005）

## ステップ 2: ADRファイルを作成する

`format/adr-template.md` のフォーマットに沿って ADR を作成する。

**ファイル名規則**: `.archgate/adrs/ARCH-NNN-<kebab-case-slug>.md`

**フロントマターのフィールド**:
- `id`: `ARCH-NNN` 形式
- `title`: 意思決定のタイトル（日本語可）
- `domain`: `backend` / `frontend` / `infra` / `fullstack` のいずれか
- `rules`: lintルールを追加した場合 `true`、しない場合 `false`
- `status`: 通常 `Accepted`（廃止は `Deprecated`、別ADRに置き換えは `Superseded`）
- `date`: 今日の日付（YYYY-MM-DD）
- `files`: ルール関連ファイルのパス一覧（rules.ts を作った場合に追記）

各セクションの書き方:
- **Context**: なぜこの決定が必要になったかの背景。「こうしないと何が困るか」を書く
- **Decision**: 何を決めたか。能動的・具体的に
- **Do's and Don'ts**: 開発者が迷わないよう具体的な例を入れる
- **Consequences**: Positive / Negative / Risks に分けて書く
- **Compliance and Enforcement**: どのツールで強制するかを明記する

## ステップ 3: ルールを追加する（可能な限り）

ADRの内容に応じて、以下の優先順位でlintルールを追加する。

### 優先度 1: oxlint（`.oxlintrc.json`）

`no-restricted-imports` や `no-restricted-globals` など標準ルールで表現できる場合は
`.oxlintrc.json` の `overrides` に追加する。

```json
{
  "files": ["apps/web/**/*.ts", "apps/web/**/*.tsx"],
  "rules": {
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["<禁止パターン>"],
            "message": "[ARCH-NNN] <違反時のメッセージ>"
          }
        ]
      }
    ]
  }
}
```

メッセージには `[ARCH-NNN]` のIDプレフィックスを付けて、ADRとの紐付けを明確にする。

### 優先度 2: biome（`biome.json`）

biomeのルール（`noRestrictedImports` 等）で表現できる場合は `biome.json` に追加する。

### 優先度 3: archgate rules.ts

oxlint・biomeで表現できない複雑なルール（ファイルの存在確認、依存グラフ検証等）は
`.archgate/adrs/ARCH-NNN-<slug>.rules.ts` を作成する。

```typescript
/// <reference path="../rules.d.ts" />
export default {
  rules: {
    "<rule-name>": {
      description: "<ルールの説明>",
      severity: "error",
      async check(ctx) {
        // 検証ロジック
      },
    },
  },
} satisfies RuleSet;
```

### ルールを追加しない場合

lintで自動強制できない方針（設計思想・運用ルール等）は:
- `rules: false` にする
- Compliance and Enforcement セクションに「自動検証なし。コードレビューで確認する。」と記載する

## ステップ 4: ルールの動作を検証する

ルールを追加した場合は必ず動作確認する。

**oxlintルールの場合**:
```bash
pnpm oxlint
```

**biomeルールの場合**:
```bash
pnpm biome check .
```

**archgate rules.tsの場合**:
```bash
pnpm archgate
```

検証のポイント:
- 既存の正常なコードがエラーにならないことを確認する
- 可能であれば、違反パターンのサンプルファイルを一時的に作ってエラーが出ることを確認し、確認後は削除する

## ステップ 5: ADRのフロントマターを更新する

ルール追加の結果を反映してフロントマターを更新する:
- ルールを追加した場合: `rules: true` に変更
- archgate rules.ts を作った場合: `files:` にパスを追記

## 完了の報告

以下をまとめてユーザーに報告する:
1. 作成したADRファイルのパス
2. 追加したルール（ツール名・ルール名・対象ファイルパターン）
3. 検証結果（パス/エラーがあった場合はその内容）
