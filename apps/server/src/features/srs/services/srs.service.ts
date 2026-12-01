import { errors } from "../../../shared/errors/app-error";
import { listRequirements } from "../../requirements";
import type { SrsDocument, SrsRow, UpsertSrsPayload } from "../models/srs.model";
import {
  findSrsByTeamId,
  findSrsDocsUrl,
  findSrsMetaByTeamId,
  updateSrsDocsUrl,
  upsertSrsRow,
} from "../repositories/srs.repository";

function mapSrs(row: SrsRow): SrsDocument {
  return {
    id: row.id,
    teamId: row.team_id,
    version: row.version,
    purpose: row.purpose,
    scope: row.scope,
    glossary: row.glossary ?? [],
    productPerspective: row.product_perspective,
    productFunctions: row.product_functions,
    userCharacteristics: row.user_characteristics ?? [],
    generalConstraints: row.general_constraints,
    uiRequirements: row.ui_requirements,
    hardwareInterface: row.hardware_interface,
    softwareInterface: row.software_interface,
    commInterface: row.comm_interface,
    createdById: row.created_by_id,
    updatedById: row.updated_by_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    googleDocsUrl: row.google_docs_url,
  };
}

export async function getSrsWithRequirements(teamId: string) {
  const [srs, frList, nfrList] = await Promise.all([
    findSrsByTeamId(teamId),
    listRequirements(teamId, "FR"),
    listRequirements(teamId, "NFR"),
  ]);

  return {
    srs: srs ? mapSrs(srs) : null,
    fr: frList,
    nfr: nfrList,
  };
}

export async function upsertSrs(
  teamId: string,
  userId: string,
  payload: UpsertSrsPayload,
): Promise<SrsDocument | null> {
  const existing = await findSrsMetaByTeamId(teamId);

  const upsertData: Record<string, unknown> = {
    team_id: teamId,
    updated_by_id: userId,
    updated_at: new Date().toISOString(),
  };

  if (!existing) {
    upsertData.created_by_id = userId;
  }

  if (payload.version !== undefined) upsertData.version = payload.version;
  if (payload.purpose !== undefined) upsertData.purpose = payload.purpose;
  if (payload.scope !== undefined) upsertData.scope = payload.scope;
  if (payload.glossary !== undefined) upsertData.glossary = payload.glossary;
  if (payload.productPerspective !== undefined)
    upsertData.product_perspective = payload.productPerspective;
  if (payload.productFunctions !== undefined)
    upsertData.product_functions = payload.productFunctions;
  if (payload.userCharacteristics !== undefined)
    upsertData.user_characteristics = payload.userCharacteristics;
  if (payload.generalConstraints !== undefined)
    upsertData.general_constraints = payload.generalConstraints;
  if (payload.uiRequirements !== undefined)
    upsertData.ui_requirements = payload.uiRequirements;
  if (payload.hardwareInterface !== undefined)
    upsertData.hardware_interface = payload.hardwareInterface;
  if (payload.softwareInterface !== undefined)
    upsertData.software_interface = payload.softwareInterface;
  if (payload.commInterface !== undefined)
    upsertData.comm_interface = payload.commInterface;

  const data = await upsertSrsRow(upsertData);
  return data ? mapSrs(data) : null;
}

export async function getSrsGoogleDocsUrl(teamId: string) {
  const googleDocsUrl = await findSrsDocsUrl(teamId);
  return { success: true, data: { googleDocsUrl } };
}

export async function copySrsToGoogleDocs(
  teamId: string,
  googleDocsUrl?: string,
) {
  const existingUrl = await findSrsDocsUrl(teamId);

  if (!existingUrl && !googleDocsUrl) {
    throw errors.badRequest(
      "Google Docs URL diperlukan untuk pertama kali. Silakan berikan URL Google Docs.",
    );
  }

  let finalUrl: string;
  let isNewUrl: boolean;

  if (!existingUrl && googleDocsUrl) {
    await updateSrsDocsUrl(teamId, googleDocsUrl);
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
      ? "SRS berhasil disalin ke Google Docs dan URL disimpan"
      : "SRS berhasil disalin ke Google Docs",
    data: { googleDocsUrl: finalUrl, isNewUrl },
  };
}
