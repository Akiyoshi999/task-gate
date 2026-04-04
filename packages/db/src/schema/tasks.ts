import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./auth.js";

export const tasks = pgTable("task", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status", {
    enum: ["draft", "pending_approval", "approved", "rejected"],
  })
    .notNull()
    .default("draft"),
  createdByUserId: text("created_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
