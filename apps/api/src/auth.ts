import {
  accounts,
  createDb,
  sessions,
  users,
  verifications,
} from "@task-gate/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://task_gate:task_gate@localhost:5432/task_gate";

const db = createDb(DATABASE_URL);

/**
 * Better Auth サーバー設定。
 * /api/auth/* のルートを自動生成する (sign-in, sign-up, session など)。
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      // user テーブルに追加した role カラムを Better Auth に認識させる
      role: {
        type: "string",
        required: false,
        defaultValue: "member",
        input: false, // サインアップ時に外部から指定させない
      },
    },
  },
});

export type Auth = typeof auth;
