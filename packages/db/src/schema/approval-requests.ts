import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { tasks } from "./tasks.js";

export const approvalRequests = pgTable("approval_request", {
  id: text("id").primaryKey(),
  taskId: text("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  requestedByUserId: text("requested_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  approverUserId: text("approver_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["pending", "approved", "rejected"] })
    .notNull()
    .default("pending"),
  comment: text("comment"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  decidedAt: timestamp("decided_at"),
});
