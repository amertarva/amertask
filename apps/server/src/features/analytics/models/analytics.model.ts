import { t, type Static } from "elysia";

export const AnalyticsQuery = t.Object({
  from: t.Optional(t.String()),
  to: t.Optional(t.String()),
});

export type AnalyticsQueryType = Static<typeof AnalyticsQuery>;

export interface AnalyticsAssignee {
  id: string;
  name: string;
  avatar: string | null;
  initials: string;
}

export interface AnalyticsIssueRow {
  status: string;
  priority: string;
  assignee_id: string | null;
  assignee: AnalyticsAssignee | null;
  created_at: string;
}
