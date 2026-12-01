import { errors } from "../../../shared/errors/app-error";
import type { JWTPayload } from "../../../shared/clients/jwt";
import { assertTeamAccessByTeamId } from "../../../shared/plugins/team-access.plugin";
import type {
  CreatePlanningPayload,
  IssuePlanningUpsertPayload,
  PlanningListParams,
  UpdatePlanningPayload,
} from "../models/planning.model";
import {
  deletePlanningByIssueId,
  deleteStandalonePlanningRow,
  findIssueTeamById,
  findPlanningById,
  findPlanningByIssueId,
  findPlanningByTeamAndNumber,
  findPlanningStatusInTeam,
  findPlanningsPage,
  findPromotedIssueById,
  getNextPlanningNumberRpc,
  insertStandalonePlanning,
  promotePlanningRpc,
  updateStandalonePlanningRow,
  upsertIssuePlanningRow,
} from "../repositories/planning.repository";

async function assertIssuePlanningAccess(issueId: string, user: JWTPayload) {
  const issue = await findIssueTeamById(issueId);
  if (!issue) throw errors.notFound("Issue tidak ditemukan");
  await assertTeamAccessByTeamId(issue.team_id, user);
  return issue;
}

export async function getIssuePlanning(issueId: string, user: JWTPayload) {
  await assertIssuePlanningAccess(issueId, user);
  return findPlanningByIssueId(issueId);
}

export async function upsertIssuePlanning(
  issueId: string,
  user: JWTPayload,
  payload: IssuePlanningUpsertPayload,
) {
  await assertIssuePlanningAccess(issueId, user);
  const existing = await findPlanningByIssueId(issueId);

  // Merge with existing row so omitted fields do not overwrite saved dates.
  return upsertIssuePlanningRow({
    issue_id: issueId,
    start_date:
      payload.start_date !== undefined
        ? payload.start_date || null
        : (existing?.start_date ?? null),
    due_date:
      payload.due_date !== undefined
        ? payload.due_date || null
        : (existing?.due_date ?? null),
    estimated_hours:
      payload.estimated_hours !== undefined
        ? payload.estimated_hours || 0
        : (existing?.estimated_hours ?? 0),
    plan_info:
      payload.plan_info !== undefined
        ? payload.plan_info || null
        : (existing?.plan_info ?? null),
    target_user:
      payload.target_user !== undefined
        ? payload.target_user || null
        : (existing?.target_user ?? null),
    updated_at: new Date().toISOString(),
  });
}

export async function deleteIssuePlanning(issueId: string, user: JWTPayload) {
  await assertIssuePlanningAccess(issueId, user);
  await deletePlanningByIssueId(issueId);
  return { message: "Planning data berhasil dihapus" };
}

export async function listPlannings(
  teamId: string,
  params: PlanningListParams,
) {
  const { plannings, page, limit, total } = await findPlanningsPage(
    teamId,
    params,
  );

  return {
    plannings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getPlanningById(planningId: string) {
  const data = await findPlanningById(planningId);
  if (!data) throw errors.notFound("Planning tidak ditemukan");
  return data;
}

export async function getPlanningByNumber(teamId: string, number: number) {
  if (Number.isNaN(number)) {
    throw errors.badRequest("Nomor planning tidak valid");
  }

  const data = await findPlanningByTeamAndNumber(teamId, number);
  if (!data) throw errors.notFound("Planning tidak ditemukan");
  return data;
}

export async function createPlanning(
  teamId: string,
  payload: CreatePlanningPayload,
) {
  const planningNumber = await getNextPlanningNumberRpc(teamId);

  return insertStandalonePlanning({
    team_id: teamId,
    number: planningNumber,
    title: payload.title,
    description: payload.description || null,
    priority: payload.priority || "medium",
    assignee_id: payload.assigneeId || null,
    start_date: payload.startDate || null,
    due_date: payload.dueDate || null,
    estimated_hours: payload.estimatedHours || 0,
    plan_info: payload.planInfo || null,
    target_user: payload.targetUser || null,
    status: "planned",
    issue_id: null,
  });
}

export async function updatePlanning(
  teamId: string,
  planningId: string,
  payload: UpdatePlanningPayload,
) {
  const existing = await findPlanningStatusInTeam(teamId, planningId);
  if (!existing) throw errors.notFound("Planning tidak ditemukan");

  if (existing.status !== "planned" && existing.issue_id !== null) {
    throw errors.badRequest(
      "Planning sudah dalam eksekusi, tidak bisa diubah. Edit dari Execution page.",
    );
  }

  const updateFields = Object.fromEntries(
    Object.entries({
      title: payload.title,
      description: payload.description,
      priority: payload.priority,
      assignee_id: payload.assigneeId,
      start_date: payload.startDate,
      due_date: payload.dueDate,
      estimated_hours: payload.estimatedHours,
      plan_info: payload.planInfo,
      target_user: payload.targetUser,
      status: payload.status,
      updated_at: new Date().toISOString(),
    }).filter(([, value]) => value !== undefined),
  );

  return updateStandalonePlanningRow(teamId, planningId, updateFields);
}

export async function deletePlanning(teamId: string, planningId: string) {
  const existing = await findPlanningStatusInTeam(teamId, planningId);
  if (!existing) throw errors.notFound("Planning tidak ditemukan");

  if (existing.status !== "planned" && existing.issue_id !== null) {
    throw errors.badRequest(
      "Planning sudah dalam eksekusi, tidak bisa dihapus. Hapus dari Execution page.",
    );
  }

  await deleteStandalonePlanningRow(teamId, planningId);
  return { message: "Planning berhasil dihapus" };
}

export async function promotePlanningToExecution(
  teamId: string,
  planningId: string,
  userId: string,
) {
  const existing = await findPlanningStatusInTeam(teamId, planningId);
  if (!existing) throw errors.notFound("Planning tidak ditemukan");

  const issueId = await promotePlanningRpc(planningId, userId);
  const issue = await findPromotedIssueById(issueId);
  const planningData = await findPlanningByIssueId(issueId);

  return {
    message: "Planning berhasil dipromote ke execution",
    issue: {
      ...issue,
      planning: planningData,
    },
  };
}
