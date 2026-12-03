import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type {
  ExternalProvider,
  TeamIntegrationRow,
  UserExternalAccountRow,
} from "../models/integrations.model";

export async function findUserExternalAccounts(
  userId: string,
): Promise<UserExternalAccountRow[]> {
  const { data, error } = await supabase
    .from("user_external_accounts")
    .select("*")
    .eq("user_id", userId)
    .returns<UserExternalAccountRow[]>();

  if (error) {
    throw errors.internal(`Gagal membaca akun eksternal: ${error.message}`);
  }
  return data ?? [];
}

export async function findUserExternalAccount(
  userId: string,
  provider: ExternalProvider,
): Promise<UserExternalAccountRow | null> {
  const { data, error } = await supabase
    .from("user_external_accounts")
    .select("*")
    .eq("user_id", userId)
    .eq("provider", provider)
    .maybeSingle<UserExternalAccountRow>();

  if (error) {
    throw errors.internal(`Gagal memeriksa akun ${provider}: ${error.message}`);
  }
  return data ?? null;
}

export async function findExternalAccountsByUserIds(
  userIds: string[],
  provider: ExternalProvider,
): Promise<UserExternalAccountRow[]> {
  if (userIds.length === 0) return [];

  const { data, error } = await supabase
    .from("user_external_accounts")
    .select("*")
    .in("user_id", userIds)
    .eq("provider", provider)
    .returns<UserExternalAccountRow[]>();

  if (error) {
    throw errors.internal(
      `Gagal membaca akun ${provider} anggota tim: ${error.message}`,
    );
  }
  return data ?? [];
}

export async function findUserByProviderAccount(
  provider: ExternalProvider,
  providerAccountId?: string | null,
  username?: string | null,
): Promise<UserExternalAccountRow | null> {
  if (providerAccountId) {
    const { data } = await supabase
      .from("user_external_accounts")
      .select("*")
      .eq("provider", provider)
      .eq("provider_account_id", providerAccountId)
      .maybeSingle<UserExternalAccountRow>();
    if (data) return data;
  }

  if (username) {
    const { data } = await supabase
      .from("user_external_accounts")
      .select("*")
      .eq("provider", provider)
      .ilike("username", username)
      .maybeSingle<UserExternalAccountRow>();
    if (data) return data;
  }

  return null;
}

export async function upsertUserExternalAccount(record: {
  user_id: string;
  provider: ExternalProvider;
  provider_account_id: string;
  username: string;
  avatar_url: string | null;
  access_token: string | null;
  refresh_token?: string | null;
  token_expires_at?: string | null;
}): Promise<UserExternalAccountRow> {
  const { data, error } = await supabase
    .from("user_external_accounts")
    .upsert(
      { ...record, updated_at: new Date().toISOString() },
      { onConflict: "user_id,provider" },
    )
    .select("*")
    .single<UserExternalAccountRow>();

  if (error || !data) {
    if (error?.code === "23505") {
      throw errors.conflict(
        `Akun ${record.provider} ini sudah terhubung dengan akun Amertask lain.`,
      );
    }
    throw errors.internal(
      `Gagal menyimpan koneksi ${record.provider}: ${error?.message ?? "No data"}`,
    );
  }
  return data;
}

export async function deleteUserExternalAccount(
  userId: string,
  provider: ExternalProvider,
): Promise<void> {
  const { error } = await supabase
    .from("user_external_accounts")
    .delete()
    .eq("user_id", userId)
    .eq("provider", provider);

  if (error) {
    throw errors.internal(`Gagal memutus akun ${provider}: ${error.message}`);
  }
}

export async function findTeamIntegrationByTeamId(
  teamId: string,
): Promise<TeamIntegrationRow | null> {
  const { data, error } = await supabase
    .from("team_integrations")
    .select("*")
    .eq("team_id", teamId)
    .maybeSingle<TeamIntegrationRow>();

  if (error) {
    throw errors.internal(`Gagal membaca integrasi tim: ${error.message}`);
  }
  return data ?? null;
}

export async function findTeamIntegrationByRepo(
  repoId?: number | null,
  repoFullName?: string | null,
): Promise<TeamIntegrationRow | null> {
  if (repoId) {
    const { data } = await supabase
      .from("team_integrations")
      .select("*")
      .eq("github_repo_id", repoId)
      .maybeSingle<TeamIntegrationRow>();
    if (data) return data;
  }

  if (repoFullName) {
    const { data } = await supabase
      .from("team_integrations")
      .select("*")
      .ilike("github_repo_full_name", repoFullName)
      .maybeSingle<TeamIntegrationRow>();
    if (data) return data;
  }

  return null;
}

export async function upsertTeamIntegration(
  teamId: string,
  fields: Partial<TeamIntegrationRow>,
): Promise<TeamIntegrationRow> {
  const { data, error } = await supabase
    .from("team_integrations")
    .upsert(
      {
        team_id: teamId,
        ...fields,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "team_id" },
    )
    .select("*")
    .single<TeamIntegrationRow>();

  if (error || !data) {
    throw errors.internal(
      `Gagal menyimpan integrasi proyek: ${error?.message ?? "No data"}`,
    );
  }
  return data;
}

export async function findTeamMetadataById(teamId: string): Promise<{
  id: string;
  slug: string;
  name: string;
  owner_id: string;
} | null> {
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
