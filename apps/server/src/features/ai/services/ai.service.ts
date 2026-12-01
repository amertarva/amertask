import { AppError, errors } from "../../../shared/errors/app-error";
import { getTeamNameById } from "../../teams";
import { callOpenRouterWithFallback } from "../clients/ai.client";
import type {
  GenerateRequirementsPayload,
  GenerateRequirementsResult,
  SrsSection,
  TeamSrsContextSummary,
} from "../models/ai.model";
import {
  buildRequirementsPrompt,
  buildSrsSectionPrompt,
  isSrsSection,
  REQUIREMENTS_SYSTEM_PROMPT,
  SRS_SYSTEM_PROMPT,
} from "../prompts/ai.prompts";
import { findTeamContextForSrsAi } from "../repositories/ai.repository";

async function gatherTeamContext(
  teamId: string,
  teamName: string,
): Promise<TeamSrsContextSummary> {
  const { backlog, planning, execution, fr, nfr } =
    await findTeamContextForSrsAi(teamId);

  const backlogSummary = backlog
    .map((i) =>
      `- #${i.number} [${i.priority}] ${i.title}: ${i.description ?? ""}`.slice(
        0,
        120,
      ),
    )
    .join("\n");

  const planningSummary = planning
    .map(
      (i) =>
        `- #${i.number} ${i.title} (${i.planning?.start_date ?? "?"} → ${i.planning?.due_date ?? "?"})`,
    )
    .join("\n");

  const executionSummary = execution
    .map((i) => `- #${i.number} ${i.title} [${i.status}]`)
    .join("\n");

  const frSummary = fr
    .map((r) => `- ${r.code} [${r.priority}]: ${r.description}`)
    .join("\n");

  const nfrSummary = nfr
    .map(
      (r) =>
        `- ${r.code} [${r.priority}][${r.nfr_category ?? ""}]: ${r.description}`,
    )
    .join("\n");

  return {
    teamName,
    backlogCount: backlog.length,
    planningCount: planning.length,
    executionCount: execution.length,
    backlogSummary: backlogSummary || "Belum ada data",
    planningSummary: planningSummary || "Belum ada data",
    executionSummary: executionSummary || "Belum ada data",
    frSummary: frSummary || "Belum ada FR",
    nfrSummary: nfrSummary || "Belum ada NFR",
  };
}

export async function generateRequirementsDraft(
  teamId: string,
  payload: GenerateRequirementsPayload,
): Promise<GenerateRequirementsResult> {
  const teamName = await getTeamNameById(teamId);
  const userPrompt = buildRequirementsPrompt({
    teamName,
    issueTitle: payload.issueTitle,
    issueDescription: payload.issueDescription ?? "",
    role: payload.role,
  });

  try {
    const rawText = await callOpenRouterWithFallback({
      systemPrompt: REQUIREMENTS_SYSTEM_PROMPT,
      userPrompt,
      title: "Amertask - Requirements Generator",
      maxTokens: 2000,
      temperature: 0.7,
    });

    const clean = rawText.replace(/```json\n?|```\n?/g, "").trim();
    const parsed = JSON.parse(clean) as GenerateRequirementsResult;

    if (!parsed.fr || !Array.isArray(parsed.fr)) {
      throw new Error("Invalid response: missing or invalid 'fr' array");
    }
    if (!parsed.nfr || !Array.isArray(parsed.nfr)) {
      throw new Error("Invalid response: missing or invalid 'nfr' array");
    }

    return parsed;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal generate requirements";
    throw new AppError(500, "AI_ERROR", message);
  }
}

export async function generateSrsSectionDraft(
  teamId: string,
  section: string,
): Promise<{ section: SrsSection; content: string }> {
  if (!isSrsSection(section)) {
    throw errors.badRequest(`Section SRS tidak valid: ${section}`);
  }

  const teamName = await getTeamNameById(teamId);
  const ctx = await gatherTeamContext(teamId, teamName);
  const userPrompt = buildSrsSectionPrompt(section, ctx);

  try {
    const rawText = await callOpenRouterWithFallback({
      systemPrompt: SRS_SYSTEM_PROMPT,
      userPrompt,
      title: "Amertask - SRS Generator",
      maxTokens: 1500,
      temperature: 0.7,
    });

    const clean = rawText
      .replace(/^```(?:json)?\n?/i, "")
      .replace(/\n?```$/i, "")
      .trim();

    return { section, content: clean };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal generate section SRS";
    throw new AppError(500, "AI_GENERATE_ERROR", message);
  }
}
