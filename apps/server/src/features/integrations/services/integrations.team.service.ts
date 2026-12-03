import { randomBytes } from "node:crypto";
import { resolveExistingUserId } from "../../../shared/clients/user-identity";
import { errors } from "../../../shared/errors/app-error";
import {
  buildDiscordActivityPayload,
  isDiscordOAuthConfigured,
  sendDiscordWebhookMessage,
} from "../../../shared/integrations/discord";
import {
  deleteGitHubRepoWebhook,
  ensureGitHubRepoWebhook,
  fetchGitHubUserRepos,
  isGitHubOAuthConfigured,
} from "../../../shared/integrations/github";
import { getTeamMembers, updateTeamSettings } from "../../teams";
import type {
  ConnectGitHubRepoPayload,
  ExternalProvider,
  UpdateDiscordSettingsPayload,
} from "../models/integrations.model";
import {
  findExternalAccountsByUserIds,
  findTeamIntegrationByTeamId,
  findTeamMetadataById,
  findUserExternalAccount,
  upsertTeamIntegration,
} from "../repositories/integrations.accounts.repository";

function splitRepoFullName(fullName: string): { owner: string; repo: string } {
  const [owner, repo] = fullName.trim().split("/");
  if (!owner || !repo) {
    throw errors.badRequest("Format repository harus owner/repo.");
  }
  return { owner, repo };
}

export async function resolveTeamDiscordMentionIds(
  teamId: string,
): Promise<string[]> {
  const [members, teamMeta] = await Promise.all([
    getTeamMembers(teamId),
    findTeamMetadataById(teamId),
  ]);

  const userIds = Array.from(
    new Set([
      ...members.map((member) => member.id),
      ...(teamMeta?.owner_id ? [teamMeta.owner_id] : []),
    ]),
  );

  const discordAccounts = await findExternalAccountsByUserIds(
    userIds,
    "discord",
  );
  return discordAccounts.map((acc) => acc.provider_account_id);
}

export async function getTeamIntegrationsOverview(teamId: string) {
  const [integration, members] = await Promise.all([
    findTeamIntegrationByTeamId(teamId),
    getTeamMembers(teamId),
  ]);

  const memberIds = members.map((member) => member.id);
  const discordAccounts = await findExternalAccountsByUserIds(
    memberIds,
    "discord",
  );
  const discordByUserId = new Map(
    discordAccounts.map((account) => [account.user_id, account]),
  );

  return {
    configured: {
      github: isGitHubOAuthConfigured(),
      discord: isDiscordOAuthConfigured(),
      webhookPublicUrl: Boolean(process.env.GITHUB_WEBHOOK_PUBLIC_URL?.trim()),
    },
    github: {
      connected: Boolean(integration?.github_repo_full_name),
      repoId: integration?.github_repo_id ?? null,
      repoFullName: integration?.github_repo_full_name ?? null,
      webhookActive: Boolean(integration?.github_webhook_id),
      lastSyncedAt: integration?.last_synced_at ?? null,
    },
    discord: {
      connected: Boolean(integration?.discord_webhook_url),
      guildId: integration?.discord_guild_id ?? null,
      channelId: integration?.discord_channel_id ?? null,
      channelName: integration?.discord_channel_name ?? null,
      notifyOnPush: integration?.notify_on_push ?? true,
      notifyOnPr: integration?.notify_on_pr ?? true,
    },
    memberDiscordStatus: members.map((member) => {
      const account = discordByUserId.get(member.id);
      return {
        userId: member.id,
        name: member.name,
        initials: member.initials,
        avatar: member.avatar,
        role: member.role,
        discordConnected: Boolean(account),
        discordUsername: account?.username ?? null,
      };
    }),
  };
}

export async function listUserGitHubReposForTeam(
  userId: string,
  email?: string,
) {
  const canonicalId = await resolveExistingUserId(userId, email);
  const githubAccount = await findUserExternalAccount(canonicalId, "github");
  if (!githubAccount?.access_token) {
    throw errors.badRequest(
      "Hubungkan akun GitHub Anda terlebih dahulu di Pengaturan Akun.",
    );
  }

  const repos = await fetchGitHubUserRepos(githubAccount.access_token);
  return { repos };
}

export async function connectTeamGitHubRepo(
  teamId: string,
  userId: string,
  email: string | undefined,
  payload: ConnectGitHubRepoPayload,
) {
  const canonicalId = await resolveExistingUserId(userId, email);
  const githubAccount = await findUserExternalAccount(canonicalId, "github");
  if (!githubAccount?.access_token) {
    throw errors.badRequest(
      "Hubungkan akun GitHub Anda terlebih dahulu di Pengaturan Akun.",
    );
  }

  const { owner, repo } = splitRepoFullName(payload.repoFullName);
  const webhookSecret =
    process.env.GITHUB_WEBHOOK_SECRET?.trim() || randomBytes(24).toString("hex");
  const webhookPublicUrl = process.env.GITHUB_WEBHOOK_PUBLIC_URL?.trim();

  let webhookId: number | null = null;
  let webhookWarning: string | null = null;

  if (webhookPublicUrl) {
    try {
      const hook = await ensureGitHubRepoWebhook({
        accessToken: githubAccount.access_token,
        owner,
        repo,
        webhookUrl: webhookPublicUrl,
        secret: webhookSecret,
      });
      webhookId = hook.id;
    } catch (err) {
      webhookWarning =
        err instanceof Error
          ? err.message
          : "Webhook otomatis gagal dipasang; sinkronisasi manual tetap aktif.";
    }
  } else {
    webhookWarning =
      "GITHUB_WEBHOOK_PUBLIC_URL belum diatur di server; sinkronisasi manual tetap aktif.";
  }

  await upsertTeamIntegration(teamId, {
    github_installation_id: payload.installationId ?? null,
    github_repo_id: payload.repoId,
    github_repo_full_name: `${owner}/${repo}`,
    github_webhook_id: webhookId,
    github_webhook_secret: webhookSecret,
    connected_by_id: canonicalId,
  });

  await updateTeamSettings(teamId, {
    integrations: { githubRepo: `https://github.com/${owner}/${repo}` },
  });

  const overview = await getTeamIntegrationsOverview(teamId);
  return { ...overview, webhookWarning };
}

export async function updateTeamDiscordPreferences(
  teamId: string,
  payload: UpdateDiscordSettingsPayload,
) {
  const existing = await findTeamIntegrationByTeamId(teamId);
  if (!existing?.discord_webhook_url) {
    throw errors.badRequest("Channel Discord belum terhubung ke proyek ini.");
  }

  await upsertTeamIntegration(teamId, {
    ...(payload.notifyOnPush !== undefined && {
      notify_on_push: payload.notifyOnPush,
    }),
    ...(payload.notifyOnPr !== undefined && {
      notify_on_pr: payload.notifyOnPr,
    }),
  });

  return getTeamIntegrationsOverview(teamId);
}

export async function sendTeamDiscordTest(teamId: string, actorName: string) {
  const [integration, teamMeta, mentionIds] = await Promise.all([
    findTeamIntegrationByTeamId(teamId),
    findTeamMetadataById(teamId),
    resolveTeamDiscordMentionIds(teamId),
  ]);

  if (!integration?.discord_webhook_url || !teamMeta) {
    throw errors.badRequest("Channel Discord belum terhubung ke proyek ini.");
  }

  const payload = buildDiscordActivityPayload({
    teamName: teamMeta.name,
    teamSlug: teamMeta.slug,
    actorName,
    eventLabel: "mengirim pesan tes integrasi",
    title: "Koneksi Discord Amertask Aktif",
    description:
      "Pembaruan commit, branch, dan Pull Request dari GitHub dengan kode TASK-xx akan dikirim ke channel ini beserta tag anggota tim.",
    mentionDiscordIds: mentionIds,
    color: 0x2b5c49,
  });

  const result = await sendDiscordWebhookMessage(
    integration.discord_webhook_url,
    payload,
  );
  if (!result.ok) {
    throw errors.badRequest(
      `Gagal mengirim pesan tes Discord: ${result.error ?? "Unknown error"}`,
    );
  }

  return {
    success: true,
    taggedMembersCount: mentionIds.length,
  };
}

export async function disconnectTeamIntegration(
  teamId: string,
  userId: string,
  email: string | undefined,
  provider: ExternalProvider,
) {
  const existing = await findTeamIntegrationByTeamId(teamId);
  if (!existing) {
    return getTeamIntegrationsOverview(teamId);
  }

  if (provider === "github") {
    if (existing.github_repo_full_name && existing.github_webhook_id) {
      const canonicalId = await resolveExistingUserId(userId, email);
      const account = await findUserExternalAccount(canonicalId, "github");
      if (account?.access_token) {
        const [owner, repo] = existing.github_repo_full_name.split("/");
        if (owner && repo) {
          await deleteGitHubRepoWebhook(
            account.access_token,
            owner,
            repo,
            existing.github_webhook_id,
          );
        }
      }
    }

    await upsertTeamIntegration(teamId, {
      github_installation_id: null,
      github_repo_id: null,
      github_repo_full_name: null,
      github_webhook_id: null,
      github_webhook_secret: null,
    });
    await updateTeamSettings(teamId, { integrations: { githubRepo: "" } });
  } else {
    await upsertTeamIntegration(teamId, {
      discord_guild_id: null,
      discord_guild_name: null,
      discord_channel_id: null,
      discord_channel_name: null,
      discord_webhook_id: null,
      discord_webhook_url: null,
    });
  }

  return getTeamIntegrationsOverview(teamId);
}
