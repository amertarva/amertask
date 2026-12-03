import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type { IssueRecord } from "../models/issues.model";
import { createIssue } from "./issues.service";

export interface TeamIssueBrief {
  id: string;
  number: number;
  title: string;
  status: string;
  assignee_id: string | null;
}

export async function findTeamIssuesByNumbers(
  teamId: string,
  numbers: number[],
): Promise<TeamIssueBrief[]> {
  if (numbers.length === 0) return [];

  const { data, error } = await supabase
    .from("issues")
    .select("id, number, title, status, assignee_id")
    .eq("team_id", teamId)
    .in("number", numbers)
    .returns<TeamIssueBrief[]>();

  if (error) {
    throw errors.internal(`Gagal mencari isu berdasarkan nomor: ${error.message}`);
  }
  return data ?? [];
}

export async function applyIssueAutomation(params: {
  issueId: string;
  teamId: string;
  currentStatus: string;
  targetStatus?: string | null;
  onlyIfStatusIn?: string[];
  addLoggedHours?: number | null;
  markCompleted?: boolean;
}): Promise<{ previousStatus: string; nextStatus: string; statusChanged: boolean }> {
  let nextStatus = params.currentStatus;
  let statusChanged = false;

  const canTransition =
    Boolean(params.targetStatus) &&
    params.targetStatus !== params.currentStatus &&
    (!params.onlyIfStatusIn ||
      params.onlyIfStatusIn.includes(params.currentStatus));

  if (canTransition && params.targetStatus) {
    const { error } = await supabase
      .from("issues")
      .update({
        status: params.targetStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.issueId)
      .eq("team_id", params.teamId);

    if (!error) {
      nextStatus = params.targetStatus;
      statusChanged = true;
    }
  }

  const shouldTouchPlanning =
    (params.addLoggedHours && params.addLoggedHours > 0) ||
    params.markCompleted ||
    nextStatus === "done";

  if (shouldTouchPlanning) {
    const { data: existingPlan } = await supabase
      .from("issue_planning")
      .select("id, actual_hours, completed_at")
      .eq("issue_id", params.issueId)
      .maybeSingle<{
        id: string;
        actual_hours: number | null;
        completed_at: string | null;
      }>();

    const nextActualHours =
      params.addLoggedHours && params.addLoggedHours > 0
        ? Math.round(
            ((existingPlan?.actual_hours ?? 0) + params.addLoggedHours) * 100,
          ) / 100
        : existingPlan?.actual_hours ?? null;

    const completedAt =
      params.markCompleted || nextStatus === "done"
        ? existingPlan?.completed_at ?? new Date().toISOString()
        : existingPlan?.completed_at ?? null;

    const planStatus =
      nextStatus === "done"
        ? "completed"
        : nextStatus === "in_progress" || nextStatus === "in_review"
          ? "in_execution"
          : undefined;

    if (existingPlan) {
      await supabase
        .from("issue_planning")
        .update({
          actual_hours: nextActualHours,
          completed_at: completedAt,
          ...(planStatus ? { status: planStatus } : {}),
        })
        .eq("id", existingPlan.id);
    } else {
      await supabase.from("issue_planning").insert({
        issue_id: params.issueId,
        team_id: params.teamId,
        actual_hours: nextActualHours,
        completed_at: completedAt,
        status: planStatus ?? "in_execution",
      });
    }
  }

  return {
    previousStatus: params.currentStatus,
    nextStatus,
    statusChanged,
  };
}

export async function createIssueFromGitHubCommit(params: {
  teamId: string;
  userId: string;
  title: string;
  description?: string;
  status?: string;
  assigneeId?: string;
}): Promise<IssueRecord> {
  return createIssue(params.teamId, params.userId, {
    title: params.title,
    description: params.description,
    status: params.status ?? "in_progress",
    priority: "medium",
    assigneeId: params.assigneeId,
    source: "manual",
    isTriaged: true,
  });
}
