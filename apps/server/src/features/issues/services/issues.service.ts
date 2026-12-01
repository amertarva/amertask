import { errors } from "../../../shared/errors/app-error";
import type { JWTPayload } from "../../../shared/clients/jwt";
import { assertTeamAccessByTeamId } from "../../../shared/plugins/team-access.plugin";
import { createNotification } from "../../inbox";
import type {
  CreateIssuePayload,
  IssueFilters,
  IssueRecord,
  UpdateIssuePayload,
} from "../models/issues.model";
import {
  deleteIssueRow,
  findIssueDetailById,
  findIssueOwnerTeam,
  findIssuePlanningSummary,
  findIssuesPage,
  findLastIssueNumber,
  findPlanningSummariesByIssueIds,
  insertIssueRow,
  updateIssueRow,
  upsertIssuePriorityReason,
} from "../repositories/issues.repository";

interface PostgrestErrorLike {
  message?: string;
  details?: string;
  hint?: string;
}

function toIssueDbPayload(
  payload: Partial<CreateIssuePayload & UpdateIssuePayload>,
): Record<string, unknown> {
  const mapped: Record<string, unknown> = {
    title: payload.title,
    description: payload.description,
    status: payload.status,
    priority: payload.priority,
    labels: payload.labels,
    assignee_id: payload.assigneeId,
    parent_issue_id:
      "parentIssueId" in payload ? payload.parentIssueId : undefined,
    source: "source" in payload ? payload.source : undefined,
    is_triaged: payload.isTriaged,
  };

  return Object.fromEntries(
    Object.entries(mapped).filter(([, value]) => value !== undefined),
  );
}

function isUnsupportedBugStatusError(error: PostgrestErrorLike | null): boolean {
  if (!error) return false;
  const combined =
    `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`.toLowerCase();
  const isEnumError =
    combined.includes("invalid input value") && combined.includes("enum");
  const isCheckConstraintError =
    combined.includes("violates check constraint") ||
    (combined.includes("check constraint") && combined.includes("status"));

  return (isEnumError || isCheckConstraintError) && combined.includes("bug");
}

export async function listIssues(teamId: string, params: IssueFilters) {
  const { issues, page, limit, total } = await findIssuesPage(teamId, params);

  if (issues.length > 0) {
    const planningData = await findPlanningSummariesByIssueIds(
      issues.map((issue) => issue.id),
    );
    const planningMap = new Map(planningData.map((p) => [p.issue_id, p]));
    for (const issue of issues) {
      issue.planning = planningMap.get(issue.id) ?? null;
    }
  }

  return {
    issues,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getIssueById(
  id: string,
  user: JWTPayload,
): Promise<IssueRecord> {
  const data = await findIssueDetailById(id);
  if (!data) throw errors.notFound("Issue tidak ditemukan");

  await assertTeamAccessByTeamId(data.team_id, user);
  data.planning = await findIssuePlanningSummary(id);
  return data;
}

export async function createIssue(
  teamId: string,
  userId: string,
  payload: CreateIssuePayload,
): Promise<IssueRecord> {
  const nextNumber = (await findLastIssueNumber(teamId)) + 1;
  const dbPayload = toIssueDbPayload(payload);

  const insertPayload: Record<string, unknown> = {
    ...dbPayload,
    team_id: teamId,
    created_by_id: userId,
    number: nextNumber,
  };

  let { data, error } = await insertIssueRow(insertPayload);

  // Older DB schemas may not allow status="bug"; fall back to untriaged without overriding status.
  if (error && dbPayload.status === "bug" && isUnsupportedBugStatusError(error)) {
    const fallbackPayload: Record<string, unknown> = {
      ...insertPayload,
      is_triaged: false,
    };
    delete fallbackPayload.status;
    ({ data, error } = await insertIssueRow(fallbackPayload));
  }

  if (error || !data) {
    throw errors.internal(
      `Gagal membuat issue: ${error?.message ?? "No data returned"}`,
    );
  }

  if (data.assignee_id && data.assignee_id !== userId) {
    createNotification({
      userId: data.assignee_id,
      type: "issue_assigned",
      title: `Anda di-assign ke issue #${data.number}`,
      body: data.title,
      issueId: data.id,
      teamId,
    });
  }

  return data;
}

export async function updateIssue(
  id: string,
  payload: UpdateIssuePayload,
  user: JWTPayload,
): Promise<IssueRecord> {
  const oldIssue = await getIssueById(id, user);
  const dbPayload = toIssueDbPayload(payload);

  if (dbPayload.status === "bug" && dbPayload.is_triaged === undefined) {
    dbPayload.is_triaged = false;
  }

  const updatePayload: Record<string, unknown> = {
    ...dbPayload,
    updated_at: new Date().toISOString(),
  };

  let { data, error } = await updateIssueRow(id, updatePayload);

  if (error && dbPayload.status === "bug" && isUnsupportedBugStatusError(error)) {
    const fallbackPayload: Record<string, unknown> = {
      ...updatePayload,
      is_triaged: false,
    };
    delete fallbackPayload.status;
    ({ data, error } = await updateIssueRow(id, fallbackPayload));
  }

  if (error || !data) {
    throw errors.internal(
      `Gagal update issue: ${error?.message ?? "No data returned"}`,
    );
  }

  if (payload.reason !== undefined) {
    await upsertIssuePriorityReason(id, payload.reason ?? null);
  }

  if (
    payload.assigneeId &&
    payload.assigneeId !== oldIssue.assignee_id &&
    payload.assigneeId !== user.sub
  ) {
    createNotification({
      userId: payload.assigneeId,
      type: "issue_assigned",
      title: `Anda di-assign ke issue #${data.number}`,
      body: data.title,
      issueId: data.id,
      teamId: data.team_id,
    });
  }

  return data;
}

export async function deleteIssue(id: string, user: JWTPayload) {
  const existing = await findIssueOwnerTeam(id);
  if (!existing) {
    throw errors.notFound("Issue tidak ditemukan");
  }

  await assertTeamAccessByTeamId(existing.team_id, user);
  await deleteIssueRow(id);
  return { message: "Issue berhasil dihapus" };
}
