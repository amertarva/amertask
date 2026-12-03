export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordWebhookPayload {
  content: string;
  username?: string;
  embeds?: Array<{
    title: string;
    description?: string;
    url?: string;
    color?: number;
    fields?: DiscordEmbedField[];
    footer?: { text: string };
    timestamp?: string;
  }>;
  allowed_mentions: {
    parse: string[];
    users: string[];
  };
}

export interface DiscordActivityNotificationInput {
  teamName: string;
  teamSlug: string;
  actorName: string;
  eventLabel: string;
  title: string;
  description?: string;
  url?: string;
  issueKeys?: string[];
  branchName?: string | null;
  statusTransition?: string | null;
  loggedHours?: number | null;
  mentionDiscordIds: string[];
  color?: number;
}

const MAX_DISCORD_USER_MENTIONS = 100;

export function buildDiscordActivityPayload(
  input: DiscordActivityNotificationInput,
): DiscordWebhookPayload {
  const uniqueUsers = Array.from(
    new Set(
      input.mentionDiscordIds
        .map((id) => id.trim())
        .filter((id) => /^\d{15,22}$/.test(id)),
    ),
  ).slice(0, MAX_DISCORD_USER_MENTIONS);

  const mentionPrefix =
    uniqueUsers.length > 0
      ? `${uniqueUsers.map((id) => `<@${id}>`).join(" ")}\n`
      : "";

  const fields: DiscordEmbedField[] = [];
  if (input.issueKeys && input.issueKeys.length > 0) {
    fields.push({
      name: "Kode Tugas",
      value: input.issueKeys.join(", "),
      inline: true,
    });
  }
  if (input.branchName) {
    fields.push({
      name: "Branch",
      value: `\`${input.branchName}\``,
      inline: true,
    });
  }
  if (input.statusTransition) {
    fields.push({
      name: "Perubahan Status",
      value: input.statusTransition,
      inline: true,
    });
  }
  if (input.loggedHours && input.loggedHours > 0) {
    fields.push({
      name: "Waktu Tercatat",
      value: `+${input.loggedHours} jam`,
      inline: true,
    });
  }

  return {
    username: "Amertask",
    content: `${mentionPrefix}**${input.actorName}** ${input.eventLabel} pada proyek **${input.teamName}** (${input.teamSlug}).`,
    embeds: [
      {
        title: input.title.slice(0, 250),
        description: input.description?.slice(0, 1500),
        url: input.url,
        color: input.color ?? 0x2b5c49,
        fields: fields.length > 0 ? fields : undefined,
        footer: { text: `Amertask • ${input.teamSlug}` },
        timestamp: new Date().toISOString(),
      },
    ],
    // Restrict mentions strictly to known team member snowflakes so commit messages cannot trigger @everyone.
    allowed_mentions: {
      parse: [],
      users: uniqueUsers,
    },
  };
}

export async function sendDiscordWebhookMessage(
  webhookUrl: string,
  payload: DiscordWebhookPayload,
): Promise<{ ok: boolean; status: number; error?: string }> {
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // Keep below GitHub's 10s webhook timeout on serverless deployments.
      signal: AbortSignal.timeout(5500),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      return {
        ok: false,
        status: response.status,
        error: text.slice(0, 200) || `HTTP ${response.status}`,
      };
    }

    return { ok: true, status: response.status };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : "Gagal menghubungi Discord",
    };
  }
}
