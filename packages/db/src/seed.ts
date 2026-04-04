import "dotenv/config";
import bcrypt from "bcryptjs";
import { createDb } from "./connection.js";
import { accounts, approvalRequests, sessions, tasks, users } from "./index.js";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://task_gate:task_gate@localhost:5432/task_gate";

const db = createDb(DATABASE_URL);

async function seed() {
  console.log("🌱 Seeding database...");

  // 冪等性確保: 既存データを削除（外部キー制約の逆順で削除）
  await db.delete(approvalRequests);
  await db.delete(tasks);
  await db.delete(sessions);
  await db.delete(accounts);
  await db.delete(users);

  const now = new Date();

  // ユーザーを作成
  const [alice, bob, carol] = await db
    .insert(users)
    .values([
      {
        id: crypto.randomUUID(),
        name: "Alice Member",
        email: "alice@example.com",
        emailVerified: true,
        role: "member",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: crypto.randomUUID(),
        name: "Bob Approver",
        email: "bob@example.com",
        emailVerified: true,
        role: "approver",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: crypto.randomUUID(),
        name: "Carol Admin",
        email: "carol@example.com",
        emailVerified: true,
        role: "admin",
        createdAt: now,
        updatedAt: now,
      },
    ])
    .returning();

  console.log(`  ✓ Users created: ${alice.email}, ${bob.email}, ${carol.email}`);

  // パスワードをハッシュ化して accounts テーブルに登録
  // Better Auth は providerId="credential" でメール/パスワード認証を管理する
  const passwordHash = await bcrypt.hash("password123", 10);
  await db.insert(accounts).values([
    {
      id: crypto.randomUUID(),
      accountId: alice.id,
      providerId: "credential",
      userId: alice.id,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      accountId: bob.id,
      providerId: "credential",
      userId: bob.id,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      accountId: carol.id,
      providerId: "credential",
      userId: carol.id,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    },
  ]);
  console.log("  ✓ Accounts (credentials) created");

  // サンプルタスクを作成
  const [sampleTask] = await db
    .insert(tasks)
    .values([
      {
        id: crypto.randomUUID(),
        title: "新機能の要件定義書を作成する",
        description:
          "来月リリース予定の新機能について、要件定義書を作成し承認を得る必要があります。",
        status: "draft",
        createdByUserId: alice.id,
        createdAt: now,
      },
    ])
    .returning();

  console.log(`  ✓ Sample task created: "${sampleTask.title}"`);

  console.log("");
  console.log("✅ Seed completed!");
  console.log("");
  console.log("📋 Test accounts (password: password123):");
  console.log("  alice@example.com  → role: member");
  console.log("  bob@example.com    → role: approver");
  console.log("  carol@example.com  → role: admin");

  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
