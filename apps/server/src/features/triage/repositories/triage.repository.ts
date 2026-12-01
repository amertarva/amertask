import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";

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

export async function findUntriagedIssuesByTeam(teamId: string) {
  const { data, error, count } = await supabase
    .from("issues")
    .select(
      `
      *,
      assignee:users!issues_assignee_id_fkey(id, name, avatar, initials),
      created_by:users!issues_created_by_id_fkey(id, name, avatar, initials),
      triage:issue_triage(id, reason, triage_reason, triaged_by_id, triaged_at)
    `,
      { count: "exact" },
    )
    .eq("team_id", teamId)
    .eq("is_triaged", false)
    .order("created_at", { ascending: false });

  if (error) {
    throw errors.internal(`Gagal mengambil triage issues: ${error.message}`);
  }

  return { issues: data ?? [], total: count ?? 0 };
}

export async function updateIssueForAccept(
  id: string,
  fields: Record<string, unknown>,
) {
  const { data, error } = await supabase
    .from("issues")
    .update(fields)
    .eq("id", id)
    .select("*")
    .maybeSingle<Record<string, unknown>>();

  if (error) {
    throw errors.internal(`Gagal menerima issue: ${error.message}`);
  }
  return data ?? null;
}

export async function updateIssueForDecline(id: string) {
  const { data, error } = await supabase
    .from("issues")
    .update({
      is_triaged: true,
      status: "cancelled",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    throw errors.internal(`Gagal menolak issue: ${error.message}`);
  }
  return data ?? null;
}

export async function upsertTriageMetadata(record: {
  issue_id: string;
  reason: string | null;
  triage_reason: string | null;
  triaged_by_id?: string | null;
  triaged_at: string;
}) {
  const { error } = await supabase
    .from("issue_triage")
    .upsert(record, { onConflict: "issue_id" });
  return error;
}
