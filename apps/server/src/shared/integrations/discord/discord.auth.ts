import { errors } from "../../errors/app-error";

const DISCORD_API_URL = "https://discord.com/api/v10";

export type DiscordOAuthScope = "identify" | "webhook.incoming";

export interface DiscordWebhookMeta {
  id: string;
  token: string;
  url: string;
  name: string;
  guildId: string;
  channelId: string;
}

export interface DiscordOAuthTokenResult {
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number;
  scope: string;
  webhook: DiscordWebhookMeta | null;
}

export interface DiscordUserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export function isDiscordOAuthConfigured(): boolean {
  return Boolean(
    process.env.DISCORD_CLIENT_ID?.trim() &&
      process.env.DISCORD_CLIENT_SECRET?.trim(),
  );
}

export function getDiscordRedirectUri(): string {
  const configured = process.env.DISCORD_REDIRECT_URI?.trim();
  if (configured) return configured;
  const port = process.env.PORT || "3000";
  return `http://localhost:${port}/integrations/discord/callback`;
}

export function getDiscordAuthorizeUrl(
  state: string,
  scope: DiscordOAuthScope,
): string {
  const clientId = process.env.DISCORD_CLIENT_ID?.trim();
  if (!clientId) {
    throw errors.unprocessable(
      "Integrasi Discord belum dikonfigurasi pada server (DISCORD_CLIENT_ID kosong).",
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getDiscordRedirectUri(),
    response_type: "code",
    scope,
    state,
  });

  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

export async function exchangeDiscordOAuthCode(
  code: string,
): Promise<DiscordOAuthTokenResult> {
  const clientId = process.env.DISCORD_CLIENT_ID?.trim();
  const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw errors.unprocessable("Kredensial OAuth Discord belum dikonfigurasi.");
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    code,
    redirect_uri: getDiscordRedirectUri(),
  });

  const response = await fetch(`${DISCORD_API_URL}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw errors.badRequest(
      `Pertukaran kode OAuth Discord gagal (${response.status}).`,
    );
  }

  const data = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    webhook?: {
      id: string;
      token: string;
      url?: string;
      name?: string;
      guild_id: string;
      channel_id: string;
    };
  };

  if (!data.access_token) {
    throw errors.badRequest("Access token Discord tidak ditemukan.");
  }

  const webhook: DiscordWebhookMeta | null = data.webhook
    ? {
        id: data.webhook.id,
        token: data.webhook.token,
        url:
          data.webhook.url ||
          `${DISCORD_API_URL}/webhooks/${data.webhook.id}/${data.webhook.token}`,
        name: data.webhook.name || "Amertask Webhook",
        guildId: data.webhook.guild_id,
        channelId: data.webhook.channel_id,
      }
    : null;

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresIn: data.expires_in ?? 604800,
    scope: data.scope ?? "",
    webhook,
  };
}

export async function fetchDiscordUser(
  accessToken: string,
): Promise<DiscordUserProfile> {
  const response = await fetch(`${DISCORD_API_URL}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw errors.badRequest(
      `Gagal mengambil profil akun Discord (${response.status}).`,
    );
  }

  const data = (await response.json()) as {
    id: string;
    username: string;
    global_name?: string | null;
    avatar?: string | null;
  };

  const avatarUrl = data.avatar
    ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png`
    : null;

  return {
    id: data.id,
    username: data.username,
    displayName: data.global_name || data.username,
    avatarUrl,
  };
}
