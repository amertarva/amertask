import { errors } from "../../../shared/errors/app-error";
import type { JWTPayload } from "../../../shared/clients/jwt";
import { assertTeamAccessByTeamId } from "../../../shared/plugins/team-access.plugin";
import {
  findIssueTeamById,
  findUntriagedIssuesByTeam,
  updateIssueForAccept,
  updateIssueForDecline,
  upsertTriageMetadata,
} from "../repositories/triage.repository";

async function assertIssueTriageAccess(issueId: string, user: JWTPayload) {
  if (!issueId) {
    throw errors.badRequest("id issue tidak valid");
  }

  const issue = await findIssueTeamById(issueId);
  if (!issue) {
    throw errors.notFound("Issue tidak ditemukan");
  }

  await assertTeamAccessByTeamId(issue.team_id, user);
  return issue;
}

export async function listUntriagedIssues(teamId: string) {
  if (!teamId) {
    throw errors.badRequest("teamId tidak valid");
  }
  return findUntriagedIssuesByTeam(teamId);
}

export async function acceptIssue(
  id: string,
  user: JWTPayload,
  updates?: {
    priority?: string;
    assigneeId?: string;
    labels?: string[];
    reason?: string;
    triageReason?: string;
  },
) {
  await assertIssueTriageAccess(id, user);

  const data = await updateIssueForAccept(id, {
    is_triaged: true,
    status: "in_progress",
    ...(updates?.priority && { priority: updates.priority }),
    ...(updates?.assigneeId && { assignee_id: updates.assigneeId }),
    ...(updates?.labels && { labels: updates.labels }),
    updated_at: new Date().toISOString(),
  });

  if (!data) {
    throw errors.notFound("Issue tidak ditemukan");
  }

  if (updates?.reason || updates?.triageReason) {
    const triageError = await upsertTriageMetadata({
      issue_id: id,
      reason: updates.reason || null,
      triage_reason: updates.triageReason || null,
      triaged_by_id: user.sub || null,
      triaged_at: new Date().toISOString(),
    });

    if (triageError) {
      // Triage metadata is optional; keep main accept mutation succeeded.
      console.error(
        "[triage] Failed to save triage metadata:",
        triageError.message,
      );
    }
  }

  return data;
}

export async function declineIssue(
  id: string,
  user: JWTPayload,
  reason?: string,
) {
  await assertIssueTriageAccess(id, user);

  const data = await updateIssueForDecline(id);
  if (!data) {
    throw errors.notFound("Issue tidak ditemukan");
  }

  if (reason) {
    const triageError = await upsertTriageMetadata({
      issue_id: id,
      reason,
      triage_reason: "declined",
      triaged_at: new Date().toISOString(),
    });

    if (triageError) {
      console.error(
        "[triage] Failed to save decline reason:",
        triageError.message,
      );
    }
  }

  return { message: "Issue ditolak", issueId: data.id };
}
