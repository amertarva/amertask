import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type {
  IssuePlanningRow,
  PlanningListParams,
} from "../models/planning.model";

export async function findIssueTeamById(issueId: string) {
  const { data, error } = await supabase
    .from("issues")
    .select("id, team_id")
    .eq("id", issueId)
    .maybeSingle<{ id: string; team_id: string }>();

  if (error) {
    throw errors.internal(`Gagal memeriksa issue: ${error.message}`);
  }
  return data ?? null;
}

export async function findPlanningByIssueId(issueId: string) {
  const { data, error } = await supabase
    .from("issue_planning")
    .select("*")
    .eq("issue_id", issueId)
    .maybeSingle<IssuePlanningRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function upsertIssuePlanningRow(record: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("issue_planning")
    .upsert(record, { onConflict: "issue_id" })
    .select("*")
    .single<IssuePlanningRow>();

  if (error) throw errors.internal(error.message);
  return data;
}

export async function deletePlanningByIssueId(issueId: string) {
  const { error } = await supabase
    .from("issue_planning")
    .delete()
    .eq("issue_id", issueId);

  if (error) throw errors.internal(error.message);
}

export async function findPlanningsPage(
  teamId: string,
  params: PlanningListParams,
) {
  let query = supabase
    .from("issue_planning")
    .select(
      `
      *,
      assignee:users!issue_planning_assignee_id_fkey(id, name, avatar, initials)
    `,
      { count: "exact" },
    )
    .eq("team_id", teamId);

  if (params.status) {
    const statuses = params.status
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (statuses.length > 0) query = query.in("status", statuses);
  }

  if (params.priority) {
    const priorities = params.priority
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (priorities.length > 0) query = query.in("priority", priorities);
  }

  if (params.search) query = query.ilike("title", `%${params.search}%`);
  if (params.assigneeId) query = query.eq("assignee_id", params.assigneeId);

  const sortBy = params.sortBy ?? "created_at";
  const ascending = params.sortDir === "asc";
  query = query.order(sortBy, { ascending });

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, params.limit ?? 20);
  query = query.range((page - 1) * limit, page * limit - 1);

  const { data, error, count } = await query;
  if (error) {
    throw errors.internal(`Gagal mengambil daftar planning: ${error.message}`);
  }

  return { plannings: data ?? [], page, limit, total: count ?? 0 };
}

export async function findPlanningById(planningId: string) {
  const { data, error } = await supabase
    .from("issue_planning")
    .select(
      `
      *,
      assignee:users!issue_planning_assignee_id_fkey(id, name, avatar, initials),
      issue:issues(id, number, status)
    `,
    )
    .eq("id", planningId)
    .maybeSingle<IssuePlanningRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function findPlanningByTeamAndNumber(
  teamId: string,
  number: number,
) {
  const { data, error } = await supabase
    .from("issue_planning")
    .select(
      `
      *,
      assignee:users!issue_planning_assignee_id_fkey(id, name, avatar, initials),
      issue:issues(id, number, status)
    `,
    )
    .eq("team_id", teamId)
    .eq("number", number)
    .maybeSingle<IssuePlanningRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function getNextPlanningNumberRpc(teamId: string): Promise<number> {
  const { data, error } = await supabase.rpc("get_next_planning_number", {
    p_team_id: teamId,
  });

  if (error) {
    throw errors.internal(`Gagal generate planning number: ${error.message}`);
  }
  return data as number;
}

export async function insertStandalonePlanning(
  record: Record<string, unknown>,
) {
  const { data, error } = await supabase
    .from("issue_planning")
    .insert(record)
    .select(
      `
      *,
      assignee:users!issue_planning_assignee_id_fkey(id, name, avatar, initials)
    `,
    )
    .single<IssuePlanningRow>();

  if (error || !data) {
    throw errors.internal(
      `Gagal membuat planning: ${error?.message ?? "No data returned"}`,
    );
  }
  return data;
}

export async function findPlanningStatusInTeam(
  teamId: string,
  planningId: string,
) {
  const { data, error } = await supabase
    .from("issue_planning")
    .select("id, status, issue_id")
    .eq("id", planningId)
    .eq("team_id", teamId)
    .maybeSingle<{ id: string; status: string | null; issue_id: string | null }>();

  if (error) {
    throw errors.internal(`Gagal check planning: ${error.message}`);
  }
  return data ?? null;
}

export async function updateStandalonePlanningRow(
  teamId: string,
  planningId: string,
  fields: Record<string, unknown>,
) {
  const { data, error } = await supabase
    .from("issue_planning")
    .update(fields)
    .eq("id", planningId)
    .eq("team_id", teamId)
    .select(
      `
      *,
      assignee:users!issue_planning_assignee_id_fkey(id, name, avatar, initials)
    `,
    )
    .single<IssuePlanningRow>();

  if (error || !data) {
    throw errors.internal(
      `Gagal update planning: ${error?.message ?? "No data returned"}`,
    );
  }
  return data;
}

export async function deleteStandalonePlanningRow(
  teamId: string,
  planningId: string,
) {
  const { error } = await supabase
    .from("issue_planning")
    .delete()
    .eq("id", planningId)
    .eq("team_id", teamId);

  if (error) {
    throw errors.internal(`Gagal hapus planning: ${error.message}`);
  }
}

export async function promotePlanningRpc(
  planningId: string,
  userId: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("promote_planning_to_execution", {
    p_planning_id: planningId,
    p_user_id: userId,
  });

  if (error) {
    throw errors.internal(
      `Gagal promote planning ke execution: ${error.message}`,
    );
  }
  return data as string;
}

export async function findPromotedIssueById(issueId: string) {
  const { data, error } = await supabase
    .from("issues")
    .select(
      `
      *,
      assignee:users!issues_assignee_id_fkey(id, name, avatar, initials),
      created_by:users!issues_created_by_id_fkey(id, name, avatar, initials)
    `,
    )
    .eq("id", issueId)
    .single<Record<string, unknown>>();

  if (error || !data) {
    throw errors.internal(
      `Gagal get issue: ${error?.message ?? "No data returned"}`,
    );
  }
  return data;
}
