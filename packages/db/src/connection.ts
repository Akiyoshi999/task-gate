import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/auth.js";
import * as approvalRequestsSchema from "./schema/approval-requests.js";
import * as tasksSchema from "./schema/tasks.js";

export function createDb(databaseUrl: string) {
  const client = postgres(databaseUrl);
  return drizzle(client, {
    schema: {
      ...schema,
      ...tasksSchema,
      ...approvalRequestsSchema,
    },
  });
}

export type Db = ReturnType<typeof createDb>;
