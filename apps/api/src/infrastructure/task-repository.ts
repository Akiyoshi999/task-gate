import { type Db, tasks } from "@task-gate/db";
import { eq } from "drizzle-orm";
import type { TaskStatus } from "../domain/task.js";

export type NewTask = {
  title: string;
  description: string;
  createdByUserId: string;
};

export function createTaskRepository(db: Db) {
  return {
    async findAll() {
      return db.select().from(tasks).orderBy(tasks.createdAt);
    },

    async findById(id: string): Promise<typeof tasks.$inferSelect | null> {
      const rows = await db.select().from(tasks).where(eq(tasks.id, id));
      return rows[0] ?? null;
    },

    async create(data: NewTask) {
      const [row] = await db
        .insert(tasks)
        .values({
          id: crypto.randomUUID(),
          title: data.title,
          description: data.description,
          status: "draft",
          createdByUserId: data.createdByUserId,
          createdAt: new Date(),
        })
        .returning();
      return row;
    },

    async updateStatus(
      id: string,
      status: TaskStatus,
    ): Promise<typeof tasks.$inferSelect | null> {
      const [row] = await db
        .update(tasks)
        .set({ status })
        .where(eq(tasks.id, id))
        .returning();
      return row ?? null;
    },
  };
}

export type TaskRepository = ReturnType<typeof createTaskRepository>;
