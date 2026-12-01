import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type { AnalyticsIssueRow } from "../models/analytics.model";

export async function findTeamIssuesForAnalytics(
  teamId: string,
  fromDate: string,
  toDate: string,
): Promise<AnalyticsIssueRow[]> {
  const { data, error } = await supabase
    .from("issues")
    .select(
      `
      status,
      priority,
      assignee_id,
      created_at,
      assignee:users!issues_assignee_id_fkey(id, name, avatar, initials)
    `,
    )
    .eq("team_id", teamId)
    .gte("created_at", fromDate)
    .lte("created_at", toDate)
    .returns<AnalyticsIssueRow[]>();

  if (error) {
    throw errors.internal(`Gagal mengambil data analytics: ${error.message}`);
  }
  return data ?? [];
}
