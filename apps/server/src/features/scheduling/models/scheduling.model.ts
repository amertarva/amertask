import { t, type Static } from "elysia";

export type {
  ScheduleConflict,
  ScheduleOutput,
  ScheduleResult,
  TaskNode,
} from "../engine/scheduling.engine";

export const RescheduleBody = t.Object({
  taskId: t.String(),
  startDate: t.String(),
  dueDate: t.String(),
});

export const DependencyBody = t.Object({
  issueId: t.String(),
  dependsOnId: t.String(),
  lagDays: t.Optional(t.Number()),
});

export const RemoveDependencyBody = t.Object({
  issueId: t.String(),
  dependsOnId: t.String(),
});

export type ReschedulePayload = Static<typeof RescheduleBody>;
export type DependencyPayload = Static<typeof DependencyBody>;
export type RemoveDependencyPayload = Static<typeof RemoveDependencyBody>;
