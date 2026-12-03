import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type {
  DevActivityType,
  DevelopmentActivityRow,
} from "../models/integrations.model";

export interface DevelopmentActivityWithIssue extends DevelopmentActivityRow {
  issue?: {
    id: string;
    number: number;
    title: string;
    status: string;
  } | null;
}

export async function recordWebhookDelivery(
  deliveryId: string,
  eventName: string,
): Promise<boolean> {
  const { error } = await supabase.from("webhook_deliveries").insert({
    delivery_id: deliveryId,
    provider: "github",
    event_name: eventName,
  });

  if (error) {
    // PostgreSQL unique violation means GitHub retried an already-processed delivery.
    if (error.code === "23505") return false;
    throw errors.internal(`Gagal mencatat delivery webhook: ${error.message}`);
  }
  return true;
}

export async function upsertDevelopmentActivity(record: {
  team_id: string;
  issue_id: string | null;
  author_user_id: string | null;
  activity_type: DevActivityType;
  external_id: string;
  title: string;
  message: string | null;
  url: string | null;
  branch_name: string | null;
  state: string;
  author_github_login: string | null;
  author_avatar_url: string | null;
  logged_hours: number | null;
  metadata?: Record<string, unknown>;
  occurred_at: string;
}): Promise<DevelopmentActivityRow> {
  const { data, error } = await supabase
    .from("issue_development_activities")
    .upsert(
      {
        ...record,
        metadata: record.metadata ?? {},
      },
      { onConflict: "team_id,activity_type,external_id" },
    )
    .select("*")
    .single<DevelopmentActivityRow>();

  if (error || !data) {
    throw errors.internal(
      `Gagal menyimpan aktivitas development: ${error?.message ?? "No data"}`,
    );
  }
  return data;
}

export async function findDevelopmentActivitiesByIssueId(
  issueId: string,
): Promise<DevelopmentActivityRow[]> {
  const { data, error } = await supabase
    .from("issue_development_activities")
    .select("*")
    .eq("issue_id", issueId)
    .order("occurred_at", { ascending: false })
    .returns<DevelopmentActivityRow[]>();

  if (error) {
    throw errors.internal(
      `Gagal mengambil aktivitas development isu: ${error.message}`,
    );
  }
  return data ?? [];
}

export async function findTeamCommitActivities(
  teamId: string,
  filter: "all" | "unlinked",
  limit = 30,
): Promise<DevelopmentActivityWithIssue[]> {
  let query = supabase
    .from("issue_development_activities")
    .select(
      `
      *,
      issue:issues(id, number, title, status)
    `,
    )
    .eq("team_id", teamId)
    .eq("activity_type", "commit")
    .order("occurred_at", { ascending: false })
    .limit(Math.min(100, Math.max(1, limit)));

  if (filter === "unlinked") {
    query = query.is("issue_id", null);
  }

  const { data, error } = await query.returns<DevelopmentActivityWithIssue[]>();
  if (error) {
    throw errors.internal(`Gagal mengambil daftar commit: ${error.message}`);
  }
  return data ?? [];
}

export async function findTeamActivityById(
  teamId: string,
  activityId: string,
): Promise<DevelopmentActivityRow | null> {
  const { data, error } = await supabase
    .from("issue_development_activities")
    .select("*")
    .eq("team_id", teamId)
    .eq("id", activityId)
    .maybeSingle<DevelopmentActivityRow>();

  if (error) {
    throw errors.internal(`Gagal memeriksa aktivitas commit: ${error.message}`);
  }
  return data ?? null;
}

export async function linkActivityToIssue(
  activityId: string,
  issueId: string,
): Promise<DevelopmentActivityWithIssue> {
  const { data, error } = await supabase
    .from("issue_development_activities")
    .update({ issue_id: issueId })
    .eq("id", activityId)
    .select(
      `
      *,
      issue:issues(id, number, title, status)
    `,
    )
    .single<DevelopmentActivityWithIssue>();

  if (error || !data) {
    throw errors.internal(
      `Gagal menautkan commit ke isu: ${error?.message ?? "No data"}`,
    );
  }
  return data;
}

export async function findUserCommitOccurredDates(
  userIds: string[],
  startDateIso: string,
): Promise<Array<{ occurred_at: string }>> {
  if (userIds.length === 0) return [];

  const { data, error } = await supabase
    .from("issue_development_activities")
    .select("occurred_at")
    .in("author_user_id", userIds)
    .eq("activity_type", "commit")
    .gte("occurred_at", startDateIso)
    .returns<Array<{ occurred_at: string }>>();

  // Keep user activity endpoint resilient if migration has not yet been applied.
  if (error) return [];
  return data ?? [];
}

export async function findUserIdByEmail(
  email?: string | null,
): Promise<string | null> {
  if (!email?.trim()) return null;
  const { data } = await supabase
    .from("users")
    .select("id")
    .ilike("email", email.trim())
    .maybeSingle<{ id: string }>();

  return data?.id ?? null;
}
