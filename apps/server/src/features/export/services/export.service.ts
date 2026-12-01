import { AppError } from "../../../shared/errors/app-error";
import {
  googleDocsService,
  type BacklogItem,
  type ExecutionItem,
  type PlanningItem,
  type RequirementItem,
} from "../../../shared/integrations/google-docs";
import type {
  ExportType,
  RawIssueRow,
  RawIssueUser,
  RawIssueUserRelation,
  RawRequirementRow,
  TeamExportContext,
} from "../models/export.model";
import {
  findRequirementsForExport,
  findSrsDocumentForExport,
  findStandalonePlanningsForExport,
  findTeamExportContext,
  findTriagedIssuesWithPlanning,
} from "../repositories/export.repository";

function pickRelatedUser(value: RawIssueUserRelation): RawIssueUser | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

function pickTriageReason(
  triage: RawIssueRow["triage"],
): string | undefined {
  if (!triage) return undefined;
  const entry = Array.isArray(triage) ? triage[0] : triage;
  return entry?.reason ?? undefined;
}

function getErrorStatusCode(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;

  const code = (error as { code?: unknown }).code;
  if (typeof code === "number" && Number.isFinite(code)) return code;
  if (typeof code === "string") {
    const parsed = Number(code);
    if (Number.isFinite(parsed)) return parsed;
  }

  const responseStatus = (error as { response?: { status?: unknown } }).response
    ?.status;
  if (typeof responseStatus === "number" && Number.isFinite(responseStatus)) {
    return responseStatus;
  }

  return null;
}

function mapExportTypeLabel(type: ExportType): string {
  switch (type) {
    case "planning":
      return "Planning";
    case "backlog":
      return "Backlog";
    case "execution":
      return "Execution";
    case "requirements":
      return "Requirements";
    case "srs":
      return "SRS";
  }
}

function resolveTargetDocsUrl(
  team: TeamExportContext,
  type: ExportType,
): string | null {
  if (type === "requirements") return team.rDocsUrl;
  if (type === "srs") return team.srsDocsUrl;
  if (!team.separateDocsEnabled) return team.googleDocsUrl;

  if (type === "backlog") return team.backlogDocsUrl || team.googleDocsUrl;
  if (type === "planning") return team.planningDocsUrl || team.googleDocsUrl;
  return team.executionDocsUrl || team.googleDocsUrl;
}

function mapRequirementItems(rows: RawRequirementRow[]): RequirementItem[] {
  return rows.map((req) => ({
    id: req.id,
    type: req.type,
    description: req.description,
    priority: req.priority,
    acceptanceCriteria: req.acceptance_criteria ?? undefined,
    nfrCategory: req.nfr_category ?? undefined,
    createdAt: req.created_at,
    issue: req.issue ?? null,
  }));
}

async function loadPlanningExportData(
  team: TeamExportContext,
): Promise<PlanningItem[]> {
  const rows = await findStandalonePlanningsForExport(team.id);
  return rows.map((planning) => {
    const assignee = pickRelatedUser(planning.assignee);
    return {
      id: planning.id,
      number: planning.number,
      teamSlug: team.slug,
      title: planning.title,
      description: planning.description ?? undefined,
      planInfo: planning.plan_info ?? planning.description ?? undefined,
      assignedUser: assignee?.name ?? undefined,
      status: planning.status,
      priority: planning.priority,
      createdBy: undefined,
      startDate: planning.start_date ?? undefined,
      dueDate: planning.due_date ?? undefined,
      estimatedHours: planning.estimated_hours ?? undefined,
    };
  });
}

async function loadBacklogExportData(
  team: TeamExportContext,
): Promise<BacklogItem[]> {
  const issueList = await findTriagedIssuesWithPlanning(team.id);
  return issueList
    .filter((issue) => issue.status === "backlog")
    .map((issue) => ({
      id: issue.id,
      number: issue.number,
      teamSlug: team.slug,
      title: issue.title,
      description: issue.description ?? undefined,
      targetUser: issue.planning?.target_user ?? undefined,
      priority: issue.priority,
      reason: pickTriageReason(issue.triage),
    }));
}

async function loadExecutionExportData(
  team: TeamExportContext,
): Promise<ExecutionItem[]> {
  const issueList = await findTriagedIssuesWithPlanning(team.id);
  const allowedStatuses = new Set([
    "backlog",
    "todo",
    "in_progress",
    "in_review",
    "done",
    "cancelled",
  ]);

  return issueList
    .filter((issue) => allowedStatuses.has(issue.status))
    .map((issue) => {
      const assignee = pickRelatedUser(issue.assignee);
      return {
        id: issue.id,
        number: issue.number,
        teamSlug: team.slug,
        title: issue.title,
        assignedUser: assignee?.name ?? undefined,
        status: issue.status,
        notes: issue.description ?? undefined,
        updatedAt:
          issue.updated_at || issue.created_at || new Date().toISOString(),
      };
    });
}

export async function exportTeamDocs(params: {
  teamId: string;
  type: ExportType;
}) {
  const { teamId, type } = params;
  const team = await findTeamExportContext(teamId);
  const targetDocsUrl = resolveTargetDocsUrl(team, type);

  if (!targetDocsUrl) {
    const urlTypeMessage =
      type === "requirements"
        ? "Requirements (R-Docs)"
        : type === "srs"
          ? "SRS"
          : "Google Docs";

    throw new AppError(
      422,
      "DOCS_NOT_CONFIGURED",
      `${urlTypeMessage} URL belum dikonfigurasi. Buka Settings proyek lalu isi ${urlTypeMessage} URL di bagian Integrasi.`,
    );
  }

  const documentId = googleDocsService.extractDocumentId(targetDocsUrl);
  if (!documentId) {
    throw new AppError(
      422,
      "INVALID_DOCS_URL",
      "URL Google Docs tidak valid. Gunakan format https://docs.google.com/document/d/{ID}/edit.",
    );
  }

  try {
    let exportedCount = 0;

    if (type === "planning") {
      const items = await loadPlanningExportData(team);
      exportedCount = items.length;
      await googleDocsService.exportPlanning(documentId, items, team.name);
    } else if (type === "backlog") {
      const items = await loadBacklogExportData(team);
      exportedCount = items.length;
      await googleDocsService.exportBacklog(documentId, items, team.name);
    } else if (type === "execution") {
      const items = await loadExecutionExportData(team);
      exportedCount = items.length;
      await googleDocsService.exportExecution(documentId, items, team.name);
    } else if (type === "requirements") {
      const rows = await findRequirementsForExport(team.id);
      const items = mapRequirementItems(rows);
      exportedCount = items.length;
      await googleDocsService.exportRequirements(
        documentId,
        items,
        team.name,
        team.slug,
      );
    } else if (type === "srs") {
      const [srsDoc, reqRows] = await Promise.all([
        findSrsDocumentForExport(team.id),
        findRequirementsForExport(team.id, true),
      ]);
      const requirements = mapRequirementItems(reqRows);
      exportedCount = requirements.length;
      await googleDocsService.exportSrs(
        documentId,
        srsDoc,
        requirements,
        team.name,
        team.slug,
      );
    }

    return {
      success: true,
      message: `${mapExportTypeLabel(type)} berhasil disalin ke Google Docs`,
      documentUrl: targetDocsUrl,
      exportedAt: new Date().toISOString(),
      totalItems: exportedCount,
    };
  } catch (error: unknown) {
    if (error instanceof AppError) throw error;

    const statusCode = getErrorStatusCode(error);
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";

    console.error(`[google-docs] Export ${type} failed:`, message);

    if (
      statusCode === 403 ||
      /permission|insufficient|forbidden/i.test(message)
    ) {
      throw new AppError(
        403,
        "DOCS_PERMISSION_DENIED",
        "Tidak bisa menulis ke Google Docs. Pastikan dokumen sudah di-share ke email service account dengan akses Editor.",
      );
    }

    if (statusCode === 404 || /not found/i.test(message)) {
      throw new AppError(
        404,
        "DOCS_NOT_FOUND",
        "Dokumen Google Docs tidak ditemukan. Cek kembali URL dokumen.",
      );
    }

    throw new AppError(500, "EXPORT_FAILED", message);
  }
}
