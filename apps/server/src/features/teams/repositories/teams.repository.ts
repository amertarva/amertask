import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type {
  TeamBasicRow,
  TeamInviteRole,
  TeamRow,
  UpdateTeamSettingsDbPayload,
} from "../models/teams.model";

export interface MemberUserRow {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  initials: string;
}

export interface MembershipWithUserRow {
  id?: string;
  user_id?: string;
  role: string | null;
  joined_at: string;
  user: MemberUserRow | null;
}

export async function findMembershipsByUserIds(userIds: string[]) {
  const { data, error } = await supabase
    .from("team_members")
    .select("team_id, role")
    .in("user_id", userIds)
    .returns<Array<{ team_id: string | null; role: string | null }>>();

  if (error) {
    throw errors.internal(`Gagal mengambil daftar membership: ${error.message}`);
  }
  return data ?? [];
}

export async function findOwnedTeamsByUserIds(userIds: string[]) {
  const { data, error } = await supabase
    .from("teams")
    .select("id, slug, name, avatar, type")
    .in("owner_id", userIds)
    .returns<TeamBasicRow[]>();

  if (error) {
    throw errors.internal(`Gagal mengambil tim owner: ${error.message}`);
  }
  return data ?? [];
}

export async function findTeamsBasicByIds(teamIds: string[]) {
  if (teamIds.length === 0) return [];

  const { data, error } = await supabase
    .from("teams")
    .select("id, slug, name, avatar, type")
    .in("id", teamIds)
    .returns<TeamBasicRow[]>();

  if (error) {
    throw errors.internal(
      `Gagal mengambil detail tim membership: ${error.message}`,
    );
  }
  return data ?? [];
}

export async function findTeamBySlug(slug: string): Promise<TeamRow | null> {
  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .ilike("slug", slug)
    .maybeSingle<TeamRow>();

  if (error) return null;
  return data ?? null;
}

export async function findTeamById(teamId: string): Promise<TeamRow | null> {
  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .eq("id", teamId)
    .maybeSingle<TeamRow>();

  if (error) return null;
  return data ?? null;
}

export async function findTeamIdentityById(teamId: string) {
  const { data, error } = await supabase
    .from("teams")
    .select("id, slug, name, owner_id")
    .eq("id", teamId)
    .maybeSingle<{ id: string; slug: string; name: string; owner_id: string }>();

  if (error) {
    throw errors.internal(`Gagal memeriksa tim: ${error.message}`);
  }
  return data ?? null;
}

export async function findTeamIdBySlug(slug: string): Promise<string | null> {
  const { data } = await supabase
    .from("teams")
    .select("id")
    .ilike("slug", slug)
    .maybeSingle<{ id: string }>();

  return data?.id ?? null;
}

export async function findTriagedIssueStatuses(teamId: string) {
  const { data } = await supabase
    .from("issues")
    .select("status")
    .eq("team_id", teamId)
    .eq("is_triaged", true)
    .returns<Array<{ status: string }>>();

  return data ?? [];
}

export async function insertTeamWithCreator(payload: {
  slug: string;
  name: string;
  type: string;
  ownerId: string;
}): Promise<TeamRow> {
  const { data: team, error: teamError } = await supabase
    .from("teams")
    .insert({
      slug: payload.slug,
      name: payload.name,
      type: payload.type,
      owner_id: payload.ownerId,
    })
    .select("*")
    .single<TeamRow>();

  if (teamError || !team) {
    throw errors.internal("Gagal membuat tim");
  }

  const { error: memberError } = await supabase.from("team_members").insert({
    team_id: team.id,
    user_id: payload.ownerId,
    role: "pm",
  });

  if (memberError) {
    await supabase.from("teams").delete().eq("id", team.id);
    throw errors.internal("Gagal menambahkan member");
  }

  return team;
}

export async function updateTeamRow(
  teamId: string,
  updates: UpdateTeamSettingsDbPayload,
): Promise<TeamRow> {
  const { data, error } = await supabase
    .from("teams")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", teamId)
    .select("*")
    .single<TeamRow>();

  if (error || !data) {
    throw errors.internal("Gagal update pengaturan tim");
  }
  return data;
}

export async function deleteTeamCascade(teamId: string) {
  const { error: issuesError } = await supabase
    .from("issues")
    .delete()
    .eq("team_id", teamId);
  if (issuesError) {
    throw errors.internal(`Gagal menghapus issue proyek: ${issuesError.message}`);
  }

  const { error: membersError } = await supabase
    .from("team_members")
    .delete()
    .eq("team_id", teamId);
  if (membersError) {
    throw errors.internal(
      `Gagal menghapus anggota proyek: ${membersError.message}`,
    );
  }

  const { error: teamDeleteError } = await supabase
    .from("teams")
    .delete()
    .eq("id", teamId);
  if (teamDeleteError) {
    throw errors.internal(
      `Gagal menghapus data proyek: ${teamDeleteError.message}`,
    );
  }
}

export async function findTeamMembersWithUser(teamId: string) {
  const { data, error } = await supabase
    .from("team_members")
    .select("id, role, joined_at, user:users(id, name, email, avatar, initials)")
    .eq("team_id", teamId)
    .returns<MembershipWithUserRow[]>();

  if (error) {
    throw errors.internal("Gagal mengambil daftar member");
  }
  return data ?? [];
}

export async function findTeamMemberWithUser(teamId: string, userId: string) {
  const { data, error } = await supabase
    .from("team_members")
    .select(
      "user_id, role, joined_at, user:users(id, name, email, avatar, initials)",
    )
    .eq("team_id", teamId)
    .eq("user_id", userId)
    .maybeSingle<MembershipWithUserRow>();

  if (error) {
    throw errors.internal(`Gagal mengambil detail member: ${error.message}`);
  }
  return data ?? null;
}

export async function findTeamMembershipsForUsers(
  teamId: string,
  userIds: string[],
  limit?: number,
) {
  let query = supabase
    .from("team_members")
    .select("user_id, role")
    .eq("team_id", teamId)
    .in("user_id", userIds);

  if (limit) query = query.limit(limit);

  const { data, error } = await query.returns<
    Array<{ user_id: string; role: string | null }>
  >();

  if (error) {
    throw errors.internal(`Gagal memeriksa status member: ${error.message}`);
  }
  return data ?? [];
}

export async function deleteTeamMembersByUserIds(
  teamId: string,
  userIds: string[],
) {
  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("team_id", teamId)
    .in("user_id", userIds);

  if (error) {
    throw errors.internal(`Gagal menghapus anggota tim: ${error.message}`);
  }
}

export async function insertTeamMember(
  teamId: string,
  userId: string,
  role: TeamInviteRole,
) {
  const { error } = await supabase.from("team_members").insert({
    team_id: teamId,
    user_id: userId,
    role,
  });

  return error;
}
