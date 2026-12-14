import type { Locale } from "@/lib/i18n/locale";
import { translate } from "@/lib/i18n/translate";
import type { TaskStatus, TaskStatusDefinition } from "./task-types";

const statusKeys = { "To Do": "taskWork.toDo", "In Progress": "taskWork.inProgress", Done: "taskWork.done" } as const satisfies Record<TaskStatus, string>;
export const taskBucketLabels = { Upcoming: "projectDetail.taskUpcoming", "Due Today": "projectDetail.taskToday", Overdue: "projectDetail.taskOverdue", Completed: "projectDetail.taskCompleted" } as const;

// 기능 : URL 쿼리에서 실제 할 일 요약에 해당하는 값만 읽는다.
export function readTaskBucket(value: string | null): keyof typeof taskBucketLabels | "" {
  return value && Object.hasOwn(taskBucketLabels, value) ? value as keyof typeof taskBucketLabels : "";
}

// 기능 : 기본 이름은 표시 언어로 표현하고 사용자가 정한 이름은 원문 그대로 읽는다.
export function taskStatusLabel(locale: Locale, { id, name }: Pick<TaskStatusDefinition, "id" | "name">) {
  return id === name ? translate(locale, { key: statusKeys[id] }) : name;
}
