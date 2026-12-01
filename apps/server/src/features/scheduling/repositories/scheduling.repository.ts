import { supabase } from "../../../shared/clients/supabase";
import { AppError, errors } from "../../../shared/errors/app-error";

export interface PlanningScheduleRow {
  issue_id: string;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number | null;
}

export interface GraphIssueRow {
  id: string;
  number: number;
  title: string;
  status: string;
  priority: string;
  team_id: string;
  assignee: { name: string; initials: string; avatar?: string | null } | null;
}

export interface IssueDependencyRow {
  issue_id: string;
  depends_on: string;
  type?: string | null;
  lag_days: number | null;
}

export async function findAllLinkedPlanningRows() {
  const { data, error } = await supabase
    .from("issue_planning")
    .select("issue_id, start_date, due_date, estimated_hours")
    .not("issue_id", "is", null)
    .returns<PlanningScheduleRow[]>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function findPlanningRowsByIssueIds(issueIds: string[]) {
  if (issueIds.length === 0) return [];
  const { data, error } = await supabase
    .from("issue_planning")
    .select("issue_id, start_date, due_date, estimated_hours")
    .in("issue_id", issueIds)
    .not("issue_id", "is", null)
    .returns<PlanningScheduleRow[]>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function findGraphIssuesForTeam(
  teamId: string,
  issueIds: string[],
) {
  const { data, error } = await supabase
    .from("issues")
    .select(
      `
      id,
      number,
      title,
      status,
      priority,
      team_id,
      assignee:users!issues_assignee_id_fkey(name, initials, avatar)
    `,
    )
    .in("id", issueIds)
    .eq("team_id", teamId)
    .returns<GraphIssueRow[]>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function findTeamIssueStatuses(teamId: string) {
  const { data, error } = await supabase
    .from("issues")
    .select("id, status")
    .eq("team_id", teamId)
    .returns<Array<{ id: string; status: string }>>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function findDependenciesByIssueIds(issueIds: string[]) {
  const { data, error } = await supabase
    .from("issue_dependencies")
    .select("issue_id, depends_on, type, lag_days")
    .in("issue_id", issueIds)
    .returns<IssueDependencyRow[]>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function findAllDependencies() {
  const { data, error } = await supabase
    .from("issue_dependencies")
    .select("issue_id, depends_on, lag_days")
    .returns<IssueDependencyRow[]>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function upsertScheduleDates(
  issueId: string,
  startDate: string,
  dueDate: string,
) {
  const { error } = await supabase.from("issue_planning").upsert(
    {
      issue_id: issueId,
      start_date: startDate,
      due_date: dueDate,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "issue_id" },
  );
  return error;
}

export async function hasCircularDependencyRpc(
  issueId: string,
  dependsOnId: string,
): Promise<boolean> {
  const { data } = await supabase.rpc("check_circular_dependency", {
    p_issue_id: issueId,
    p_depends_on: dependsOnId,
  });
  return Boolean(data);
}

export async function insertDependencyRow(
  issueId: string,
  dependsOnId: string,
  lagDays: number,
) {
  const { error } = await supabase.from("issue_dependencies").insert({
    issue_id: issueId,
    depends_on: dependsOnId,
    lag_days: lagDays,
  });

  if (error) {
    throw new AppError(422, "DEPENDENCY_ERROR", error.message);
  }
}

export async function deleteDependencyRow(
  issueId: string,
  dependsOnId: string,
) {
  const { error } = await supabase
    .from("issue_dependencies")
    .delete()
    .eq("issue_id", issueId)
    .eq("depends_on", dependsOnId);

  if (error) throw errors.internal(error.message);
}
