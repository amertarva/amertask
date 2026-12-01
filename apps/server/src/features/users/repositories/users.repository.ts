import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type { UpdateProfilePayload, UserRow } from "../models/users.model";

export async function findUserById(userId: string): Promise<UserRow | null> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle<UserRow>();

  if (error) {
    throw errors.internal(`Gagal mengambil user: ${error.message}`);
  }
  return data ?? null;
}

export async function updateUserRow(
  userId: string,
  updates: UpdateProfilePayload,
): Promise<UserRow | null> {
  const { data, error } = await supabase
    .from("users")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select("*")
    .maybeSingle<UserRow>();

  if (error) {
    throw errors.internal(`Gagal update user: ${error.message}`);
  }
  return data ?? null;
}

export async function findUserIssueCreatedDates(
  userIds: string[],
  startIso: string,
): Promise<Array<{ created_at: string }>> {
  const { data, error } = await supabase
    .from("issues")
    .select("created_at")
    .in("created_by_id", userIds)
    .gte("created_at", startIso)
    .order("created_at", { ascending: true })
    .returns<Array<{ created_at: string }>>();

  if (error) {
    throw errors.internal("Gagal mengambil aktivitas");
  }
  return data ?? [];
}
