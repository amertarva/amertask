import { supabase } from "../../../shared/clients/supabase";
import { errors } from "../../../shared/errors/app-error";
import type { RequirementRow } from "../models/requirements.model";

const REQ_SELECT = `
  *,
  issue:issues(number, title)
`;

export async function findRequirementsByTeam(
  teamId: string,
  type?: "FR" | "NFR",
): Promise<RequirementRow[]> {
  let query = supabase
    .from("requirements")
    .select(REQ_SELECT)
    .eq("team_id", teamId)
    .order("code", { ascending: true });

  if (type) query = query.eq("type", type);

  const { data, error } = await query.returns<RequirementRow[]>();
  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function findRequirementById(
  id: string,
): Promise<RequirementRow | null> {
  const { data, error } = await supabase
    .from("requirements")
    .select(REQ_SELECT)
    .eq("id", id)
    .maybeSingle<RequirementRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function findRequirementsByIssueId(
  issueId: string,
): Promise<RequirementRow[]> {
  const { data, error } = await supabase
    .from("requirements")
    .select(REQ_SELECT)
    .eq("issue_id", issueId)
    .order("code")
    .returns<RequirementRow[]>();

  if (error) throw errors.internal(error.message);
  return data ?? [];
}

export async function generateRequirementCodeRpc(
  teamId: string,
  type: "FR" | "NFR",
): Promise<string> {
  const { data, error } = await supabase.rpc("generate_requirement_code", {
    p_team_id: teamId,
    p_type: type,
  });

  if (error) throw errors.internal(error.message);
  return data as string;
}

export async function insertRequirementRow(record: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("requirements")
    .insert(record)
    .select("*")
    .maybeSingle<RequirementRow>();

  if (error) throw errors.internal(error.message);
  return data;
}

export async function updateRequirementRow(
  teamId: string,
  id: string,
  fields: Record<string, unknown>,
) {
  const { data, error } = await supabase
    .from("requirements")
    .update(fields)
    .eq("id", id)
    .eq("team_id", teamId)
    .select("*")
    .maybeSingle<RequirementRow>();

  if (error) throw errors.internal(error.message);
  return data ?? null;
}

export async function deleteRequirementRow(teamId: string, id: string) {
  const { error } = await supabase
    .from("requirements")
    .delete()
    .eq("id", id)
    .eq("team_id", teamId);

  if (error) throw errors.internal(error.message);
}

export async function findRequirementsDocsUrl(
  teamId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("teams")
    .select("r_docs")
    .eq("id", teamId)
    .maybeSingle<{ r_docs: string | null }>();

  if (error) throw errors.internal(error.message);
  return data?.r_docs || null;
}

export async function updateRequirementsDocsUrl(
  teamId: string,
  googleDocsUrl: string,
) {
  const { error } = await supabase
    .from("teams")
    .update({ r_docs: googleDocsUrl })
    .eq("id", teamId);

  if (error) throw errors.internal(error.message);
}
