import {
  validateTaskDescription,
  validateTaskTitle,
} from "../domain/task.js";
import type { TaskRepository } from "../infrastructure/task-repository.js";

export function createTaskService(taskRepo: TaskRepository) {
  return {
    async listTasks() {
      return taskRepo.findAll();
    },

    async createTask(
      title: string,
      description: string,
      createdByUserId: string,
    ) {
      // ドメインルールによるバリデーション
      const titleError = validateTaskTitle(title);
      if (titleError) {
        return { ok: false as const, error: titleError };
      }
      const descError = validateTaskDescription(description);
      if (descError) {
        return { ok: false as const, error: descError };
      }

      const task = await taskRepo.create({ title, description, createdByUserId });
      return { ok: true as const, task };
    },
  };
}

export type TaskService = ReturnType<typeof createTaskService>;
