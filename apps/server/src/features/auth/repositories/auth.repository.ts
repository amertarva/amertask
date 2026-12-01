import { supabase, supabaseAnon } from "../../../shared/clients/supabase";
import type { AuthUser } from "../models/auth.model";

const AUTH_USER_SELECT = "id, name, email, avatar, initials";

export async function findAuthUserIdByEmail(email: string) {
  const { data } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle<{ id: string }>();
  return data ?? null;
}

export async function findAuthUserById(id: string) {
  const { data } = await supabase
    .from("users")
    .select(AUTH_USER_SELECT)
    .eq("id", id)
    .maybeSingle<AuthUser>();
  return data ?? null;
}

export async function findAuthUserByEmail(email: string) {
  const { data } = await supabase
    .from("users")
    .select(AUTH_USER_SELECT)
    .eq("email", email)
    .maybeSingle<AuthUser>();
  return data ?? null;
}

export async function createSupabaseAuthUser(email: string, password: string) {
  return supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
}

export async function deleteSupabaseAuthUser(userId: string) {
  return supabase.auth.admin.deleteUser(userId);
}

export async function signInWithSupabasePassword(
  email: string,
  password: string,
) {
  return supabaseAnon.auth.signInWithPassword({ email, password });
}

export async function insertAuthUserProfile(payload: {
  id: string;
  name: string;
  email: string;
}) {
  return supabase
    .from("users")
    .insert(payload)
    .select(AUTH_USER_SELECT)
    .maybeSingle<AuthUser>();
}
