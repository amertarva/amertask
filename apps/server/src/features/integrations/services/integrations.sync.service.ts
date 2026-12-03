import type { JWTPayload } from "../../../shared/clients/jwt";
import { resolveExistingUserId } from "../../../shared/clients/user-identity";
import { errors } from "../../../shared/errors/app-error";
import {
  buildDiscordActivityPayload,
  sendDiscordWebhookMessage,
} from "../../../shared/integrations/discord";
import { fetchGitHubRepoCommits } from "../../../shared/integrations/github";
import {
  applyIssueAutomation,
  createIssueFromGitHubCommit,
  findTeamIssuesByNumbers,
  getIssueById,
} from "../../issues";
import type {
  LinkCommitPayload,
  SyncGitHubPayload,
} from "../models/integrations.model";
import { parseSmartCommit } from "../parsers/smart-commit.parser";
import {
  findTeamIntegrationByTeamId,
  findTeamMetadataById,
  findUserByProviderAccount,
  findUserExternalAccount,
  upsertTeamIntegration,
} from "../repositories/integrations.accounts.repository";
import {
  findDevelopmentActivitiesByIssueId,
  findTeamActivityById,
  findTeamCommitActivities,
  findUserCommitOccurredDates,
  findUserIdByEmail,
  linkActivityToIssue,
  upsertDevelopmentActivity,
} from "../repositories/integrations.activities.repository";
import { resolveTeamDiscordMentionIds } from "./integrations.team.service";

export async function syncTeamGitHubCommits(
  teamId: string,
  userId: string,
  email: string | undefined,
  payload: SyncGitHubPayload,
) {
  const [integration, teamMeta] = await Promise.all([
    findTeamIntegrationByTeamId(teamId),
    findTeamMetadataById(teamId),
  ]);

  if (!integration?.github_repo_full_name || !teamMeta) {
    throw errors.badRequest(
      "Repositori GitHub belum dihubungkan pada Pengaturan Proyek.",
    );
  }

  const canonicalId = await resolveExistingUserId(userId, email);
  let githubAccount = await findUserExternalAccount(canonicalId, "github");
  if (!githubAccount?.access_token && integration.connected_by_id) {
    githubAccount = await findUserExternalAccount(
      integration.connected_by_id,
      "github",
    );
  }
  if (!githubAccount?.access_token) {
    throw errors.badRequest(
      "Hubungkan akun GitHub Anda di Pengaturan Akun untuk menarik riwayat commit.",
    );
  }

  const [owner, repo] = integration.github_repo_full_name.split("/");
  const commits = await fetchGitHubRepoCommits({
    accessToken: githubAccount.access_token,
    owner,
    repo,
    perPage: payload.limit ?? 30,
    author: payload.onlyMine ? githubAccount.username : undefined,
  });

  let linkedCount = 0;
  let unlinkedCount = 0;

  for (const commit of commits) {
    const parsed = parseSmartCommit(commit.message, teamMeta.slug);
    const issues = await findTeamIssuesByNumbers(teamMeta.id, parsed.issueNumbers);
    const primaryIssue = issues[0] ?? null;

    const matchedAccount = await findUserByProviderAccount(
      "github",
      null,
      commit.authorLogin,
    );
    const authorUserId =
      matchedAccount?.user_id ?? (await findUserIdByEmail(commit.authorEmail));

    await upsertDevelopmentActivity({
      team_id: teamMeta.id,
      issue_id: primaryIssue?.id ?? null,
      author_user_id: authorUserId,
      activity_type: "commit",
      external_id: commit.sha,
      title: parsed.summary || commit.sha.slice(0, 7),
      message: commit.message,
      url: commit.url,
      branch_name: null,
      state: "pushed",
      author_github_login: commit.authorLogin || commit.authorName,
      author_avatar_url: commit.authorAvatarUrl,
      logged_hours: parsed.loggedHours,
      metadata: {
        comment: parsed.comment,
        targetStatus: parsed.targetStatus,
        syncedManually: true,
      },
      occurred_at: commit.occurredAt,
    });

    if (primaryIssue) {
      linkedCount++;
      if (parsed.targetStatus) {
        await applyIssueAutomation({
          issueId: primaryIssue.id,
          teamId: teamMeta.id,
          currentStatus: primaryIssue.status,
          targetStatus: parsed.targetStatus,
          markCompleted: parsed.targetStatus === "done",
        });
      }
    } else {
      unlinkedCount++;
    }
  }

  const lastSyncedAt = new Date().toISOString();
  await upsertTeamIntegration(teamId, { last_synced_at: lastSyncedAt });

  return {
    totalFetched: commits.length,
    linkedCount,
    unlinkedCount,
    lastSyncedAt,
  };
}

export async function listTeamGitHubCommits(
  teamId: string,
  filter: "all" | "unlinked" = "all",
  limit = 30,
) {
  const commits = await findTeamCommitActivities(teamId, filter, limit);
  return { commits };
}

export async function linkOrCreateIssueFromCommit(
  teamId: string,
  user: JWTPayload,
  activityId: string,
  payload: LinkCommitPayload,
) {
  const activity = await findTeamActivityById(teamId, activityId);
  if (!activity) {
    throw errors.notFound("Aktivitas commit tidak ditemukan.");
  }

  const canonicalUserId = await resolveExistingUserId(user.sub, user.email);
  let targetIssueId = payload.issueId;
  let issueNumber: number | null = null;
  let issueTitle = payload.issueTitle?.trim() || activity.title;

  if (payload.mode === "create_issue") {
    const created = await createIssueFromGitHubCommit({
      teamId,
      userId: canonicalUserId,
      title: issueTitle,
      description: [
        activity.message || activity.title,
        activity.url ? `\nReferensi GitHub: ${activity.url}` : "",
      ].join(""),
      status: payload.issueStatus || "in_progress",
      assigneeId: activity.author_user_id ?? canonicalUserId,
    });
    targetIssueId = created.id;
    issueNumber = created.number;
    issueTitle = created.title;
  } else if (!targetIssueId) {
    throw errors.badRequest("issueId wajib dipilih untuk menautkan commit.");
  }

  const updated = await linkActivityToIssue(activity.id, targetIssueId);
  issueNumber = issueNumber ?? updated.issue?.number ?? null;

  if (payload.notifyDiscord !== false) {
    const [integration, teamMeta] = await Promise.all([
      findTeamIntegrationByTeamId(teamId),
      findTeamMetadataById(teamId),
    ]);
    if (integration?.discord_webhook_url && teamMeta) {
      const mentionIds = await resolveTeamDiscordMentionIds(teamId);
      const discordPayload = buildDiscordActivityPayload({
        teamName: teamMeta.name,
        teamSlug: teamMeta.slug,
        actorName: user.name,
        eventLabel:
          payload.mode === "create_issue"
            ? "membuat pekerjaan baru dari commit GitHub"
            : "menautkan commit GitHub ke pekerjaan",
        title: issueTitle,
        description: `• [\`${activity.external_id.slice(0, 7)}\`](${activity.url ?? "#"}) ${activity.title}`,
        url: activity.url ?? undefined,
        issueKeys: issueNumber ? [`TASK-${issueNumber}`] : undefined,
        mentionDiscordIds: mentionIds,
      });
      await sendDiscordWebhookMessage(
        integration.discord_webhook_url,
        discordPayload,
      );
    }
  }

  return { activity: updated };
}

export async function getIssueDevelopmentPanel(
  issueId: string,
  user: JWTPayload,
) {
  const issue = await getIssueById(issueId, user);
  const [activities, teamMeta] = await Promise.all([
    findDevelopmentActivitiesByIssueId(issue.id),
    findTeamMetadataById(issue.team_id),
  ]);

  const slug = teamMeta?.slug ?? "TASK";
  return {
    issueId: issue.id,
    issueNumber: issue.number,
    taskCode: `TASK-${issue.number}`,
    issueKey: `${slug}-${issue.number}`,
    commits: activities.filter((a) => a.activity_type === "commit"),
    branches: activities.filter((a) => a.activity_type === "branch"),
    pullRequests: activities.filter((a) => a.activity_type === "pull_request"),
  };
}

export async function getUserCommitDatesForActivity(
  userIds: string[],
  startDateIso: string,
): Promise<string[]> {
  const rows = await findUserCommitOccurredDates(userIds, startDateIso);
  return rows.map((row) => row.occurred_at);
}
