import { t, type Static } from "elysia";

export const IssuePlanningUpsertBody = t.Object({
  start_date: t.Optional(t.String()),
  due_date: t.Optional(t.String()),
  estimated_hours: t.Optional(t.Number()),
  plan_info: t.Optional(t.String()),
  target_user: t.Optional(t.String()),
});

export const PlanningListQuery = t.Object({
  status: t.Optional(t.String()),
  priority: t.Optional(t.String()),
  assigneeId: t.Optional(t.String()),
  search: t.Optional(t.String()),
  sortBy: t.Optional(t.String()),
  sortDir: t.Optional(t.Union([t.Literal("asc"), t.Literal("desc")])),
  page: t.Optional(t.Numeric({ default: 1 })),
  limit: t.Optional(t.Numeric({ default: 20, maximum: 100 })),
});

export const CreatePlanningBody = t.Object({
  title: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  priority: t.Optional(t.String()),
  assigneeId: t.Optional(t.String()),
  startDate: t.Optional(t.String()),
  dueDate: t.Optional(t.String()),
  estimatedHours: t.Optional(t.Number()),
  planInfo: t.Optional(t.String()),
  targetUser: t.Optional(t.String()),
});

export const UpdatePlanningBody = t.Object({
  title: t.Optional(t.String()),
  description: t.Optional(t.String()),
  priority: t.Optional(t.String()),
  assigneeId: t.Optional(t.String()),
  startDate: t.Optional(t.String()),
  dueDate: t.Optional(t.String()),
  estimatedHours: t.Optional(t.Number()),
  planInfo: t.Optional(t.String()),
  targetUser: t.Optional(t.String()),
  status: t.Optional(
    t.Union([
      t.Literal("planned"),
      t.Literal("in_execution"),
      t.Literal("completed"),
      t.Literal("cancelled"),
    ]),
  ),
});

export type IssuePlanningUpsertPayload = Static<typeof IssuePlanningUpsertBody>;
export type PlanningListParams = Static<typeof PlanningListQuery>;
export type CreatePlanningPayload = Static<typeof CreatePlanningBody>;
export type UpdatePlanningPayload = Static<typeof UpdatePlanningBody>;

export interface IssuePlanningRow extends Record<string, unknown> {
  id: string;
  issue_id: string | null;
  team_id: string | null;
  status: string | null;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  plan_info: string | null;
  target_user: string | null;
}
