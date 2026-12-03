// -1 excludes cancelled tasks from total progress denominator
export const STATUS_WEIGHT: Record<string, number> = {
  backlog: 0,
  todo: 0,
  "To Do": 0,
  in_progress: 0.4,
  "In Progress": 0.4,
  in_review: 0.8,
  "In Review": 0.8,
  done: 1.0,
  Done: 1.0,
  cancelled: -1,
  Cancelled: -1,
  in_execution: 1.0,
  "In Execution": 1.0,
};

export interface ProgressTask {
  id: string;
  status: string;
  startDate: string | null;
  dueDate: string | null;
  estimatedHours?: number;
}

export interface ProgressResult {
  percentage: number;
  raw: number;
  totalTasks: number;
  doneTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  todoTasks: number;
  cancelledTasks: number;
  method: "weighted" | "simple";
  breakdown: Array<{
    taskId: string;
    contribution: number;
    weight: number;
    durationDays: number;
  }>;
}

function getDurationDays(
  startDate: string | null,
  dueDate: string | null,
): number {
  if (!startDate || !dueDate) return 1;
  const start = new Date(startDate);
  const end = new Date(dueDate);
  const diff = Math.ceil(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );
  return Math.max(1, diff);
}

function getTimeBasedWeight(
  status: string,
  startDate: string | null,
  dueDate: string | null,
  today: Date = new Date(),
): number {
  const baseWeight = STATUS_WEIGHT[status];
  if (baseWeight === undefined || baseWeight === -1) return baseWeight ?? 0;

  const isInProgress = status === "in_progress" || status === "In Progress";
  if (!isInProgress || !startDate || !dueDate) return baseWeight;

  const start = new Date(startDate);
  const end = new Date(dueDate);
  const totalMs = end.getTime() - start.getTime();
  const elapsedMs = today.getTime() - start.getTime();
  if (totalMs <= 0) return baseWeight;

  const timeProgress = Math.max(0, Math.min(1, elapsedMs / totalMs));
  // Cap at 0.90 so only completed tasks reach 100%
  return Math.min(0.9, 0.4 + timeProgress * 0.45);
}

export function calculateWeightedProgress(
  tasks: ProgressTask[],
  today: Date = new Date(),
): ProgressResult {
  const activeTasks = tasks.filter((t) => STATUS_WEIGHT[t.status] !== -1);
  const cancelledTasks = tasks.filter((t) => STATUS_WEIGHT[t.status] === -1);

  if (activeTasks.length === 0) {
    return {
      percentage: 0,
      raw: 0,
      totalTasks: 0,
      doneTasks: 0,
      inProgressTasks: 0,
      inReviewTasks: 0,
      todoTasks: 0,
      cancelledTasks: cancelledTasks.length,
      method: "weighted",
      breakdown: [],
    };
  }

  const taskDurations = activeTasks.map((t) => ({
    task: t,
    duration: getDurationDays(t.startDate, t.dueDate),
  }));

  const totalDuration = taskDurations.reduce(
    (sum, { duration }) => sum + duration,
    0,
  );

  let weightedSum = 0;
  const breakdown = taskDurations.map(({ task, duration }) => {
    const weight = getTimeBasedWeight(
      task.status,
      task.startDate,
      task.dueDate,
      today,
    );
    const durationWeight = duration / totalDuration;
    const contribution = durationWeight * weight * 100;
    weightedSum += durationWeight * weight;

    return {
      taskId: task.id,
      contribution: Math.round(contribution * 10) / 10,
      weight: Math.round(weight * 100),
      durationDays: duration,
    };
  });

  const raw = Math.min(1, weightedSum);
  const percentage = Math.round(raw * 100);

  const count = (statuses: string[]) =>
    activeTasks.filter((t) => statuses.includes(t.status)).length;

  return {
    percentage,
    raw,
    totalTasks: activeTasks.length,
    doneTasks: count(["done", "Done", "in_execution", "In Execution"]),
    inProgressTasks: count(["in_progress", "In Progress"]),
    inReviewTasks: count(["in_review", "In Review"]),
    todoTasks: count(["backlog", "todo", "To Do"]),
    cancelledTasks: cancelledTasks.length,
    method: "weighted",
    breakdown,
  };
}

export function calculateSimpleProgress(tasks: ProgressTask[]): ProgressResult {
  const activeTasks = tasks.filter((t) => STATUS_WEIGHT[t.status] !== -1);
  const cancelledTasks = tasks.filter((t) => STATUS_WEIGHT[t.status] === -1);

  if (activeTasks.length === 0) {
    return {
      percentage: 0,
      raw: 0,
      totalTasks: 0,
      doneTasks: 0,
      inProgressTasks: 0,
      inReviewTasks: 0,
      todoTasks: 0,
      cancelledTasks: cancelledTasks.length,
      method: "simple",
      breakdown: [],
    };
  }

  const weightedSum = activeTasks.reduce((sum, t) => {
    const w = STATUS_WEIGHT[t.status];
    return sum + (w === -1 ? 0 : (w ?? 0));
  }, 0);

  const raw = weightedSum / activeTasks.length;
  const percentage = Math.round(raw * 100);

  const count = (statuses: string[]) =>
    activeTasks.filter((t) => statuses.includes(t.status)).length;

  return {
    percentage,
    raw,
    totalTasks: activeTasks.length,
    doneTasks: count(["done", "Done", "in_execution", "In Execution"]),
    inProgressTasks: count(["in_progress", "In Progress"]),
    inReviewTasks: count(["in_review", "In Review"]),
    todoTasks: count(["backlog", "todo", "To Do"]),
    cancelledTasks: cancelledTasks.length,
    method: "simple",
    breakdown: activeTasks.map((t) => ({
      taskId: t.id,
      contribution: ((STATUS_WEIGHT[t.status] ?? 0) / activeTasks.length) * 100,
      weight: (STATUS_WEIGHT[t.status] ?? 0) * 100,
      durationDays: 1,
    })),
  };
}

export function calculateProgress(tasks: ProgressTask[]): ProgressResult {
  const hasAnyDates = tasks.some((t) => t.startDate && t.dueDate);
  return hasAnyDates
    ? calculateWeightedProgress(tasks)
    : calculateSimpleProgress(tasks);
}
