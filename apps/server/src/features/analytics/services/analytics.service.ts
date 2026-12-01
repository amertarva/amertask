import { errors } from "../../../shared/errors/app-error";
import type { AnalyticsIssueRow } from "../models/analytics.model";
import { findTeamIssuesForAnalytics } from "../repositories/analytics.repository";

function calcSummary(issues: AnalyticsIssueRow[]) {
  return {
    totalIssues: issues.length,
    openIssues: issues.filter((i) =>
      ["backlog", "todo", "bug"].includes(i.status),
    ).length,
    inProgress: issues.filter((i) => i.status === "in_progress").length,
    completed: issues.filter((i) => i.status === "done").length,
    cancelled: issues.filter((i) => i.status === "cancelled").length,
  };
}

function calcByStatus(issues: AnalyticsIssueRow[]) {
  const statusCounts = [
    { status: "backlog", count: 0 },
    { status: "todo", count: 0 },
    { status: "in_progress", count: 0 },
    { status: "in_review", count: 0 },
    { status: "bug", count: 0 },
    { status: "done", count: 0 },
    { status: "cancelled", count: 0 },
  ];

  for (const issue of issues) {
    const found = statusCounts.find((s) => s.status === issue.status);
    if (found) found.count++;
  }
  return statusCounts;
}

function calcByPriority(issues: AnalyticsIssueRow[]) {
  const priorityCounts = [
    { priority: "urgent", count: 0 },
    { priority: "high", count: 0 },
    { priority: "medium", count: 0 },
    { priority: "low", count: 0 },
  ];

  for (const issue of issues) {
    const found = priorityCounts.find((p) => p.priority === issue.priority);
    if (found) found.count++;
  }
  return priorityCounts;
}

function calcByAssignee(issues: AnalyticsIssueRow[]) {
  const assigneeMap = new Map<
    string,
    { name: string; initials: string; avatar?: string; count: number }
  >();

  for (const issue of issues) {
    if (!issue.assignee_id || !issue.assignee) continue;
    const existing = assigneeMap.get(issue.assignee_id);
    if (existing) {
      existing.count++;
    } else {
      assigneeMap.set(issue.assignee_id, {
        name: issue.assignee.name,
        initials: issue.assignee.initials,
        avatar: issue.assignee.avatar ?? undefined,
        count: 1,
      });
    }
  }

  return Array.from(assigneeMap.entries()).map(([userId, data]) => ({
    userId,
    ...data,
  }));
}

function calcCompletionTrend(issues: AnalyticsIssueRow[]) {
  const completionMap = new Map<
    string,
    { date: string; created: number; completed: number }
  >();

  for (const issue of issues) {
    if (!issue.created_at || typeof issue.created_at !== "string") continue;

    const date = issue.created_at.split("T")[0];
    const entry = completionMap.get(date) ?? { date, created: 0, completed: 0 };
    entry.created++;
    if (issue.status === "done") entry.completed++;
    completionMap.set(date, entry);
  }

  return Array.from(completionMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

export async function getTeamAnalytics(
  teamId: string,
  from?: string,
  to?: string,
) {
  if (!teamId) {
    throw errors.badRequest("teamId tidak valid");
  }

  const fromDate =
    from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const toDate = to || new Date().toISOString();

  const allIssues = await findTeamIssuesForAnalytics(teamId, fromDate, toDate);

  return {
    summary: calcSummary(allIssues),
    byStatus: calcByStatus(allIssues),
    byPriority: calcByPriority(allIssues),
    byAssignee: calcByAssignee(allIssues),
    completionTrend: calcCompletionTrend(allIssues),
  };
}
