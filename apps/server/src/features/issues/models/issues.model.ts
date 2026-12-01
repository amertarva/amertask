import { t, type Static } from "elysia";

export const ListIssuesQuery = t.Object({
  status: t.Optional(t.String()),
  priority: t.Optional(t.String()),
  labels: t.Optional(t.String()),
  assigneeId: t.Optional(t.String()),
  search: t.Optional(t.String()),
  sortBy: t.Optional(t.String()),
  sortDir: t.Optional(t.Union([t.Literal("asc"), t.Literal("desc")])),
  page: t.Optional(t.Numeric({ default: 1 })),
  limit: t.Optional(t.Numeric({ default: 20, maximum: 100 })),
});

export const CreateIssueBody = t.Object({
  title: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  status: t.Optional(t.String()),
  priority: t.Optional(t.String()),
  labels: t.Optional(t.Array(t.String())),
  assigneeId: t.Optional(t.String()),
  parentIssueId: t.Optional(t.String()),
  source: t.Optional(
    t.Union([t.Literal("slack"), t.Literal("email"), t.Literal("manual")]),
  ),
  isTriaged: t.Optional(t.Boolean()),
});

export const UpdateIssueBody = t.Object({
  title: t.Optional(t.String()),
  description: t.Optional(t.String()),
  status: t.Optional(t.String()),
  priority: t.Optional(t.String()),
  labels: t.Optional(t.Array(t.String())),
  assigneeId: t.Optional(t.String()),
  isTriaged: t.Optional(t.Boolean()),
  reason: t.Optional(t.String()),
});

export type IssueFilters = Static<typeof ListIssuesQuery>;
export type CreateIssuePayload = Static<typeof CreateIssueBody>;
export type UpdateIssuePayload = Static<typeof UpdateIssueBody>;

export interface IssuePlanningSummary {
  id: string;
  issue_id: string | null;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  plan_info: string | null;
  target_user: string | null;
  completed_at: string | null;
  status: string | null;
}

export interface IssueRecord extends Record<string, unknown> {
  id: string;
  number: number;
  team_id: string;
  title: string;
  assignee_id: string | null;
  planning?: IssuePlanningSummary | null;
}
