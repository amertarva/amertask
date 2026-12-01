import { errors } from "../../../shared/errors/app-error";
import type {
  CreateRequirementPayload,
  Requirement,
  RequirementRow,
  UpdateRequirementPayload,
} from "../models/requirements.model";
import {
  deleteRequirementRow,
  findRequirementById,
  findRequirementsByIssueId,
  findRequirementsByTeam,
  findRequirementsDocsUrl,
  generateRequirementCodeRpc,
  insertRequirementRow,
  updateRequirementRow,
  updateRequirementsDocsUrl,
} from "../repositories/requirements.repository";

function mapRequirementRow(row: RequirementRow): Requirement {
  return {
    id: row.id,
    teamId: row.team_id,
    issueId: row.issue_id,
    type: row.type,
    code: row.code,
    description: row.description,
    priority: row.priority,
    nfrCategory: row.nfr_category,
    acceptanceCriteria: row.acceptance_criteria,
    createdById: row.created_by_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    issue: row.issue ?? null,
    createdBy: null,
  };
}

export async function listRequirements(
  teamId: string,
  type?: "FR" | "NFR",
): Promise<Requirement[]> {
  const rows = await findRequirementsByTeam(teamId, type);
  return rows.map(mapRequirementRow);
}

export async function getRequirementById(
  id: string,
): Promise<Requirement | null> {
  const row = await findRequirementById(id);
  return row ? mapRequirementRow(row) : null;
}

export async function getRequirementsByIssue(
  issueId: string,
): Promise<{ fr: Requirement[]; nfr: Requirement[] }> {
  const all = (await findRequirementsByIssueId(issueId)).map(mapRequirementRow);
  return {
    fr: all.filter((r) => r.type === "FR"),
    nfr: all.filter((r) => r.type === "NFR"),
  };
}

export async function createRequirement(
  teamId: string,
  userId: string,
  payload: CreateRequirementPayload,
) {
  const code = await generateRequirementCodeRpc(teamId, payload.type);

  return insertRequirementRow({
    team_id: teamId,
    issue_id: payload.issueId ?? null,
    type: payload.type,
    code,
    description: payload.description,
    priority: payload.priority ?? "MUST",
    nfr_category: payload.nfrCategory ?? null,
    acceptance_criteria: payload.acceptanceCriteria ?? null,
    created_by_id: userId,
  });
}

export async function updateRequirement(
  teamId: string,
  id: string,
  payload: UpdateRequirementPayload,
) {
  const update: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (payload.description !== undefined) update.description = payload.description;
  if (payload.priority !== undefined) update.priority = payload.priority;
  if (payload.nfrCategory !== undefined) update.nfr_category = payload.nfrCategory;
  if (payload.acceptanceCriteria !== undefined)
    update.acceptance_criteria = payload.acceptanceCriteria;
  if (payload.issueId !== undefined) update.issue_id = payload.issueId;

  const data = await updateRequirementRow(teamId, id, update);
  if (!data) throw errors.notFound("Requirement tidak ditemukan");
  return data;
}

export async function deleteRequirement(teamId: string, id: string) {
  await deleteRequirementRow(teamId, id);
  return { message: "Requirement berhasil dihapus" };
}

export async function getRequirementsGoogleDocsUrl(teamId: string) {
  const googleDocsUrl = await findRequirementsDocsUrl(teamId);
  return { success: true, data: { googleDocsUrl } };
}

export async function copyRequirementsToGoogleDocs(
  teamId: string,
  googleDocsUrl?: string,
) {
  const existingUrl = await findRequirementsDocsUrl(teamId);

  if (!existingUrl && !googleDocsUrl) {
    throw errors.badRequest(
      "Google Docs URL diperlukan untuk pertama kali. Silakan berikan URL Google Docs.",
    );
  }

  let finalUrl: string;
  let isNewUrl: boolean;

  if (!existingUrl && googleDocsUrl) {
    await updateRequirementsDocsUrl(teamId, googleDocsUrl);
    finalUrl = googleDocsUrl;
    isNewUrl = true;
  } else if (existingUrl) {
    finalUrl = existingUrl;
    isNewUrl = false;
  } else {
    throw errors.badRequest("Tidak dapat menentukan Google Docs URL");
  }

  return {
    success: true,
    message: isNewUrl
      ? "Requirements berhasil disalin ke Google Docs dan URL disimpan"
      : "Requirements berhasil disalin ke Google Docs",
    data: { googleDocsUrl: finalUrl, isNewUrl },
  };
}
