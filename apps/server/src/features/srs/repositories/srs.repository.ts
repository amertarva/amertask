import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type { SrsRow } from "../models/srs.model";

export async function findSrsByTeamId(teamId: string): Promise<SrsRow | null> {
  const { data, error } = await supabase
    .from("srs_documents")
    .select("*")
    .eq("team_id", teamId)
    .maybeSingle<SrsRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function findSrsMetaByTeamId(teamId: string) {
  const { data } = await supabase
    .from("srs_documents")
    .select("id, created_by_id")
    .eq("team_id", teamId)
    .maybeSingle<{ id: string; created_by_id: string | null }>();

  return data ?? null;
}

export async function upsertSrsRow(record: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("srs_documents")
    .upsert(record, { onConflict: "team_id" })
    .select("*")
    .maybeSingle<SrsRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function findSrsDocsUrl(teamId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("teams")
    .select("srs_docs")
    .eq("id", teamId)
    .maybeSingle<{ srs_docs: string | null }>();

  if (error) throw errors.internal(error.message);
  return data?.srs_docs || null;
}

export async function updateSrsDocsUrl(teamId: string, googleDocsUrl: string) {
  const { error } = await supabase
    .from("teams")
    .update({ srs_docs: googleDocsUrl })
    .eq("id", teamId);

  if (error) throw errors.internal(error.message);
}
