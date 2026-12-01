import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type { SrsExportDocument } from "../../../shared/integrations/google-docs";
import type {
  RawIssueRow,
  RawRequirementRow,
  StandalonePlanningRow,
  TeamExportContext,
} from "../models/export.model";

interface TeamExportRow {
  id: string;
  slug: string;
  name: string;
  google_docs_url: string | null;
  separate_docs_enabled: boolean | null;
  backlog_docs: string | null;
  planning_docs: string | null;
  execution_docs: string | null;
  r_docs: string | null;
  srs_docs: string | null;
}

export async function findTeamExportContext(
  teamId: string,
): Promise<TeamExportContext> {
  const { data: team, error } = await supabase
    .from("teams")
    .select(
      "id, slug, name, google_docs_url, separate_docs_enabled, backlog_docs, planning_docs, execution_docs, r_docs, srs_docs",
    )
    .eq("id", teamId)
    .maybeSingle<TeamExportRow>();

  if (error) {
    throw errors.internal(`Gagal memeriksa tim: ${error.message}`);
  }
  if (!team) {
    throw errors.notFound("Tim tidak ditemukan");
  }

  return {
    id: team.id,
    slug: team.slug,
    name: team.name,
    googleDocsUrl: team.google_docs_url,
    separateDocsEnabled: team.separate_docs_enabled === true,
    backlogDocsUrl: team.backlog_docs,
    planningDocsUrl: team.planning_docs,
    executionDocsUrl: team.execution_docs,
    rDocsUrl: team.r_docs,
    srsDocsUrl: team.srs_docs,
  };
}

export async function findTriagedIssuesWithPlanning(
  teamId: string,
): Promise<RawIssueRow[]> {
  const { data: issues, error: issuesError } = await supabase
    .from("issues")
    .select(
      `
      id,
      number,
      title,
      description,
      status,
      priority,
      updated_at,
      created_at,
      assignee:users!issues_assignee_id_fkey(id, name, initials),
      created_by:users!issues_created_by_id_fkey(id, name),
      triage:issue_triage(reason)
      `,
    )
    .eq("team_id", teamId)
    .eq("is_triaged", true)
    .order("number", { ascending: true })
    .returns<RawIssueRow[]>();

  if (issuesError) {
    throw errors.internal(
      `Gagal mengambil data issue untuk export: ${issuesError.message}`,
    );
  }

  const issueRows = issues ?? [];
  if (issueRows.length === 0) return [];

  const { data: planningData } = await supabase
    .from("issue_planning")
    .select(
      "issue_id, plan_info, target_user, start_date, due_date, estimated_hours",
    )
    .in(
      "issue_id",
      issueRows.map((i) => i.id),
    )
    .not("issue_id", "is", null)
    .returns<
      Array<{
        issue_id: string;
        plan_info: string | null;
        target_user: string | null;
        start_date: string | null;
        due_date: string | null;
        estimated_hours: number | null;
      }>
    >();

  const planningMap = new Map((planningData ?? []).map((p) => [p.issue_id, p]));
  return issueRows.map((issue) => ({
    ...issue,
    planning: planningMap.get(issue.id) ?? null,
  }));
}

export async function findStandalonePlanningsForExport(
  teamId: string,
): Promise<StandalonePlanningRow[]> {
  const { data, error } = await supabase
    .from("issue_planning")
    .select(
      `
      id,
      number,
      title,
      description,
      priority,
      status,
      start_date,
      due_date,
      estimated_hours,
      plan_info,
      assignee:users!issue_planning_assignee_id_fkey(id, name, initials)
      `,
    )
    .eq("team_id", teamId)
    .in("status", ["planned", "in_execution"])
    .order("number", { ascending: true })
    .returns<StandalonePlanningRow[]>();

  if (error) {
    throw errors.internal(`Gagal mengambil data planning: ${error.message}`);
  }
  return data ?? [];
}

export async function findRequirementsForExport(
  teamId: string,
  sortByType = false,
): Promise<RawRequirementRow[]> {
  let query = supabase
    .from("requirements")
    .select("*, issue:issues(id, number, title)")
    .eq("team_id", teamId);

  if (sortByType) {
    query = query.order("type", { ascending: true });
  }
  query = query.order("created_at", { ascending: true });

  const { data, error } = await query.returns<RawRequirementRow[]>();
  if (error) {
    throw errors.internal(
      `Gagal mengambil data requirements: ${error.message}`,
    );
  }
  return data ?? [];
}

export async function findSrsDocumentForExport(
  teamId: string,
): Promise<SrsExportDocument | null> {
  const { data, error } = await supabase
    .from("srs_documents")
    .select("*")
    .eq("team_id", teamId)
    .maybeSingle<SrsExportDocument>();

  if (error) {
    throw errors.internal(`Gagal mengambil data SRS: ${error.message}`);
  }
  return data ?? null;
}
