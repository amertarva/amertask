import { signJWT, verifyJWT, type JWTPayload } from "../../../shared/clients/jwt";
import { resolveExistingUserId } from "../../../shared/clients/user-identity";
import { errors } from "../../../shared/errors/app-error";
import { resolveTeamAccessBySlug } from "../../../shared/plugins/team-access.plugin";
import {
  exchangeDiscordOAuthCode,
  fetchDiscordUser,
  getDiscordAuthorizeUrl,
  isDiscordOAuthConfigured,
} from "../../../shared/integrations/discord";
import {
  exchangeGitHubOAuthCode,
  fetchGitHubUser,
  getGitHubOAuthAuthorizeUrl,
  isGitHubOAuthConfigured,
} from "../../../shared/integrations/github";
import type { ExternalProvider } from "../models/integrations.model";
import {
  deleteUserExternalAccount,
  findUserExternalAccounts,
  upsertTeamIntegration,
  upsertUserExternalAccount,
} from "../repositories/integrations.accounts.repository";

function getPrimaryFrontendUrl(): string {
  const first = (process.env.FRONTEND_URL ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)[0];
  return (first || "http://localhost:3001").replace(/\/+$/, "");
}

export async function getUserAccountsStatus(userId: string, email?: string) {
  const canonicalId = await resolveExistingUserId(userId, email);
  const rows = await findUserExternalAccounts(canonicalId);

  const github = rows.find((row) => row.provider === "github") ?? null;
  const discord = rows.find((row) => row.provider === "discord") ?? null;

  return {
    configured: {
      github: isGitHubOAuthConfigured(),
      discord: isDiscordOAuthConfigured(),
    },
    github: github
      ? {
          connected: true,
          username: github.username,
          avatarUrl: github.avatar_url,
          connectedAt: github.updated_at,
        }
      : { connected: false, username: null, avatarUrl: null, connectedAt: null },
    discord: discord
      ? {
          connected: true,
          username: discord.username,
          avatarUrl: discord.avatar_url,
          connectedAt: discord.updated_at,
        }
      : { connected: false, username: null, avatarUrl: null, connectedAt: null },
  };
}

export async function buildOAuthAuthorizeUrl(params: {
  provider: ExternalProvider;
  user: JWTPayload;
  scope?: "user" | "team";
  teamSlug?: string;
}): Promise<{ url: string }> {
  const canonicalId = await resolveExistingUserId(
    params.user.sub,
    params.user.email,
  );
  const mode = params.scope ?? "user";

  if (mode === "team") {
    if (params.provider !== "discord") {
      throw errors.badRequest(
        "OAuth level proyek hanya digunakan untuk memilih channel Discord.",
      );
    }
    if (!params.teamSlug?.trim()) {
      throw errors.badRequest("Parameter teamSlug wajib diisi.");
    }

    const access = await resolveTeamAccessBySlug(params.teamSlug, params.user);
    if (!["owner", "admin", "pm"].includes(access.userRole)) {
      throw errors.forbidden(
        "Hanya Owner, PM, atau Admin yang dapat menghubungkan Discord proyek.",
      );
    }

    const state = await signJWT(
      {
        sub: canonicalId,
        email: params.user.email,
        name: params.user.name,
        type: "oauth_discord_team",
        teamId: access.teamId,
        teamSlug: access.teamSlug,
      },
      "10m",
    );

    return { url: getDiscordAuthorizeUrl(state, "webhook.incoming") };
  }

  const stateType =
    params.provider === "github" ? "oauth_github_user" : "oauth_discord_user";

  const state = await signJWT(
    {
      sub: canonicalId,
      email: params.user.email,
      name: params.user.name,
      type: stateType,
    },
    "10m",
  );

  const url =
    params.provider === "github"
      ? getGitHubOAuthAuthorizeUrl(state)
      : getDiscordAuthorizeUrl(state, "identify");

  return { url };
}

export async function handleOAuthCallback(params: {
  provider: ExternalProvider;
  code?: string;
  state?: string;
  error?: string;
  errorDescription?: string;
}): Promise<string> {
  const frontendBase = getPrimaryFrontendUrl();
  const fallbackRedirect = `${frontendBase}/home/settings?tab=integrations`;

  if (params.error) {
    const msg = encodeURIComponent(params.errorDescription || params.error);
    return `${fallbackRedirect}&oauth_error=${msg}`;
  }

  if (!params.code || !params.state) {
    return `${fallbackRedirect}&oauth_error=${encodeURIComponent("Kode atau state OAuth tidak lengkap.")}`;
  }

  let statePayload: JWTPayload;
  try {
    statePayload = await verifyJWT(params.state);
  } catch {
    return `${fallbackRedirect}&oauth_error=${encodeURIComponent("Sesi OAuth kedaluwarsa, silakan ulangi.")}`;
  }

  try {
    if (params.provider === "github" && statePayload.type === "oauth_github_user") {
      const token = await exchangeGitHubOAuthCode(params.code);
      const profile = await fetchGitHubUser(token.accessToken);

      await upsertUserExternalAccount({
        user_id: statePayload.sub,
        provider: "github",
        provider_account_id: profile.id,
        username: profile.login,
        avatar_url: profile.avatarUrl,
        access_token: token.accessToken,
      });

      return `${frontendBase}/home/settings?tab=integrations&connected=github`;
    }

    if (params.provider === "discord" && statePayload.type === "oauth_discord_user") {
      const token = await exchangeDiscordOAuthCode(params.code);
      const profile = await fetchDiscordUser(token.accessToken);

      await upsertUserExternalAccount({
        user_id: statePayload.sub,
        provider: "discord",
        provider_account_id: profile.id,
        username: profile.username,
        avatar_url: profile.avatarUrl,
        access_token: token.accessToken,
        refresh_token: token.refreshToken,
        token_expires_at: new Date(
          Date.now() + token.expiresIn * 1000,
        ).toISOString(),
      });

      return `${frontendBase}/home/settings?tab=integrations&connected=discord`;
    }

    if (
      params.provider === "discord" &&
      statePayload.type === "oauth_discord_team" &&
      statePayload.teamId &&
      statePayload.teamSlug
    ) {
      const token = await exchangeDiscordOAuthCode(params.code);
      if (!token.webhook) {
        throw errors.badRequest("Discord tidak mengembalikan webhook channel.");
      }

      await upsertTeamIntegration(statePayload.teamId, {
        discord_guild_id: token.webhook.guildId,
        discord_channel_id: token.webhook.channelId,
        discord_channel_name: token.webhook.name,
        discord_webhook_id: token.webhook.id,
        discord_webhook_url: token.webhook.url,
        connected_by_id: statePayload.sub,
      });

      return `${frontendBase}/projects/${statePayload.teamSlug}/settings?tab=integrations&connected=discord`;
    }

    return `${fallbackRedirect}&oauth_error=${encodeURIComponent("Tipe state OAuth tidak dikenali.")}`;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses koneksi OAuth.";
    const target =
      statePayload.teamSlug
        ? `${frontendBase}/projects/${statePayload.teamSlug}/settings?tab=integrations`
        : fallbackRedirect;
    return `${target}&oauth_error=${encodeURIComponent(message)}`;
  }
}

export async function disconnectUserAccount(
  userId: string,
  email: string | undefined,
  provider: ExternalProvider,
) {
  const canonicalId = await resolveExistingUserId(userId, email);
  await deleteUserExternalAccount(canonicalId, provider);
  return { success: true, provider };
}
