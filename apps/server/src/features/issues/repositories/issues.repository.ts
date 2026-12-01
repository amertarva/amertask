import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type {
  IssueFilters,
  IssuePlanningSummary,
  IssueRecord,
} from "../models/issues.model";

const ISSUE_SELECT = `
  *,
  assignee:users!issues_assignee_id_fkey(id, name, avatar, initials),
  created_by:users!issues_created_by_id_fkey(id, name, avatar, initials),
  triage:issue_triage(id, reason, triage_reason, triaged_by_id, triaged_at)
`;

const ISSUE_MUTATE_SELECT = `
  *,
  assignee:users!issues_assignee_id_fkey(*),
  created_by:users!issues_created_by_id_fkey(*)
`;

const PLANNING_SUMMARY_SELECT =
  "id, issue_id, start_date, due_date, estimated_hours, actual_hours, plan_info, target_user, completed_at, status";

export async function findIssuesPage(teamId: string, params: IssueFilters) {
  let query = supabase
    .from("issues")
    .select(ISSUE_SELECT, { count: "exact" })
    .eq("team_id", teamId)
    .eq("is_triaged", true);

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

  if (params.labels) {
    const labelArray = params.labels
      .split(",")
      .map((label) => label.trim())
      .filter(Boolean);
    if (labelArray.length > 0) {
      query = query.contains("labels", labelArray);
    }
  }

  const sortBy = params.sortBy ?? "created_at";
  const ascending = params.sortDir === "asc";
  query = query.order(sortBy, { ascending });

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, params.limit ?? 20);
  query = query.range((page - 1) * limit, page * limit - 1);

  const { data, error, count } = await query.returns<IssueRecord[]>();
  if (error) {
    throw errors.internal(`Gagal mengambil daftar issues: ${error.message}`);
  }

  return { issues: data ?? [], page, limit, total: count ?? 0 };
}

export async function findPlanningSummariesByIssueIds(issueIds: string[]) {
  if (issueIds.length === 0) return [];
  const { data } = await supabase
    .from("issue_planning")
    .select(PLANNING_SUMMARY_SELECT)
    .in("issue_id", issueIds)
    .not("issue_id", "is", null)
    .returns<IssuePlanningSummary[]>();
  return data ?? [];
}

export async function findIssueDetailById(id: string) {
  const { data, error } = await supabase
    .from("issues")
    .select(ISSUE_SELECT)
    .eq("id", id)
    .maybeSingle<IssueRecord>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function findIssuePlanningSummary(issueId: string) {
  const { data } = await supabase
    .from("issue_planning")
    .select(PLANNING_SUMMARY_SELECT)
    .eq("issue_id", issueId)
    .maybeSingle<IssuePlanningSummary>();
  return data ?? null;
}

export async function findIssueOwnerTeam(id: string) {
  const { data, error } = await supabase
    .from("issues")
    .select("id, team_id")
    .eq("id", id)
    .maybeSingle<{ id: string; team_id: string }>();

  if (error) {
    throw errors.internal(`Gagal memeriksa issue: ${error.message}`);
  }
  return data ?? null;
}

export async function findLastIssueNumber(teamId: string): Promise<number> {
  const { data } = await supabase
    .from("issues")
    .select("number")
    .eq("team_id", teamId)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle<{ number: number }>();

  return data?.number ?? 0;
}

export async function insertIssueRow(payload: Record<string, unknown>) {
  return supabase
    .from("issues")
    .insert(payload)
    .select(ISSUE_MUTATE_SELECT)
    .single<IssueRecord>();
}

export async function updateIssueRow(
  id: string,
  payload: Record<string, unknown>,
) {
  return supabase
    .from("issues")
    .update(payload)
    .eq("id", id)
    .select(ISSUE_MUTATE_SELECT)
    .single<IssueRecord>();
}

export async function upsertIssuePriorityReason(
  issueId: string,
  reason: string | null,
) {
  const { error } = await supabase
    .from("issue_triage")
    .upsert({ issue_id: issueId, reason }, { onConflict: "issue_id" });

  if (error) {
    throw errors.internal(
      `Gagal menyimpan alasan prioritas: ${error.message}`,
    );
  }
}

export async function deleteIssueRow(id: string) {
  const { error } = await supabase.from("issues").delete().eq("id", id);
  if (error) {
    throw errors.internal("Gagal menghapus issue");
  }
}
