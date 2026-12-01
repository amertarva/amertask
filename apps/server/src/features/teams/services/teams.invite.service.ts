import { errors } from "../../../shared/errors/app-error";
import { signJWT, verifyJWT, type JWTPayload } from "../../../shared/clients/jwt";
import {
  resolveCandidateUserIds,
  resolveExistingUserId,
} from "../../../shared/clients/user-identity";
import type { TeamInviteData, TeamInviteRole } from "../models/teams.model";
import {
  findTeamIdentityById,
  findTeamMembershipsForUsers,
  insertTeamMember,
} from "../repositories/teams.repository";

const TEAM_INVITE_TYPE = "team_invite_v1";
const DEFAULT_INVITE_EXPIRY_HOURS = 72;
const MAX_INVITE_EXPIRY_HOURS = 24 * 7;

function getFrontendBaseUrl(): string {
  const frontendUrl = (process.env.FRONTEND_URL ?? "")
    .trim()
    .replace(/\/$/, "");

  if (!frontendUrl) {
    throw errors.internal(
      "FRONTEND_URL belum di-set. Isi environment variable ini untuk membuat link undangan.",
    );
  }
  return frontendUrl;
}

function isTeamInviteRole(role: string): role is TeamInviteRole {
  return role === "admin" || role === "member" || role === "pm";
}

function normalizeInviteExpiryHours(hours?: number): number {
  if (typeof hours !== "number" || !Number.isFinite(hours)) {
    return DEFAULT_INVITE_EXPIRY_HOURS;
  }
  return Math.min(MAX_INVITE_EXPIRY_HOURS, Math.max(1, Math.floor(hours)));
}

function isDuplicateMembershipError(errorMessage?: string): boolean {
  return Boolean(
    errorMessage && /duplicate|unique|already exists/i.test(errorMessage),
  );
}

async function getInviteTeam(teamId: string, expectedSlug?: string) {
  const team = await findTeamIdentityById(teamId);
  if (!team) {
    throw errors.notFound("Tim untuk undangan ini sudah tidak tersedia");
  }

  if (
    expectedSlug &&
    String(team.slug || "").toLowerCase() !== expectedSlug.toLowerCase()
  ) {
    throw errors.badRequest("Link undangan tidak valid untuk tim ini");
  }
  return team;
}

async function parseTeamInviteToken(token: string): Promise<TeamInviteData> {
  if (!token?.trim()) {
    throw errors.badRequest("Token undangan tidak valid");
  }

  let payload: JWTPayload;
  try {
    payload = await verifyJWT(token.trim());
  } catch {
    throw errors.badRequest("Link undangan tidak valid atau sudah kedaluwarsa");
  }

  if (payload.type !== TEAM_INVITE_TYPE) {
    throw errors.badRequest("Tipe link undangan tidak dikenali");
  }

  if (
    !payload.teamId ||
    !payload.teamSlug ||
    !payload.teamName ||
    !payload.role
  ) {
    throw errors.badRequest("Isi link undangan tidak lengkap");
  }

  if (!isTeamInviteRole(payload.role)) {
    throw errors.badRequest("Role undangan tidak valid");
  }

  return {
    teamId: payload.teamId,
    teamSlug: payload.teamSlug,
    teamName: payload.teamName,
    role: payload.role,
    expiresAt:
      typeof payload.exp === "number"
        ? new Date(payload.exp * 1000).toISOString()
        : null,
  };
}

export async function createTeamInviteLink(params: {
  teamId: string;
  inviterId: string;
  inviterEmail: string;
  inviterName?: string;
  role?: TeamInviteRole;
  expiresInHours?: number;
}) {
  const team = await getInviteTeam(params.teamId);
  const inviteRole =
    params.role && isTeamInviteRole(params.role) ? params.role : "member";
  const expiresInHours = normalizeInviteExpiryHours(params.expiresInHours);

  const inviteToken = await signJWT(
    {
      sub: params.inviterId,
      email: params.inviterEmail,
      name: params.inviterName || "Team Inviter",
      type: TEAM_INVITE_TYPE,
      teamId: team.id,
      teamSlug: team.slug,
      teamName: team.name,
      role: inviteRole,
      invitedBy: params.inviterId,
    },
    `${expiresInHours}h`,
  );

  const expiresAt = new Date(
    Date.now() + expiresInHours * 60 * 60 * 1000,
  ).toISOString();

  return {
    inviteToken,
    inviteUrl: `${getFrontendBaseUrl()}/join/${encodeURIComponent(team.slug)}?invite=${encodeURIComponent(inviteToken)}`,
    role: inviteRole,
    expiresAt,
    team: { id: team.id, slug: team.slug, name: team.name },
  };
}

export async function previewTeamInvite(
  token: string,
  userId: string,
  email?: string,
) {
  const invite = await parseTeamInviteToken(token);
  const team = await getInviteTeam(invite.teamId, invite.teamSlug);
  const candidateUserIds = await resolveCandidateUserIds(userId, email);

  const memberships = await findTeamMembershipsForUsers(
    team.id,
    candidateUserIds,
    1,
  );
  const existingMembership = memberships[0];

  return {
    team: { id: team.id, slug: team.slug, name: team.name },
    role: invite.role,
    expiresAt: invite.expiresAt,
    alreadyMember: Boolean(existingMembership),
    existingRole: existingMembership?.role || null,
  };
}

export async function acceptTeamInvite(
  token: string,
  userId: string,
  email?: string,
) {
  const invite = await parseTeamInviteToken(token);
  const team = await getInviteTeam(invite.teamId, invite.teamSlug);

  const canonicalUserId = await resolveExistingUserId(userId, email);
  const candidateUserIds = await resolveCandidateUserIds(
    canonicalUserId,
    email,
  );
  if (!candidateUserIds.includes(canonicalUserId)) {
    candidateUserIds.push(canonicalUserId);
  }

  const existingMemberships = await findTeamMembershipsForUsers(
    team.id,
    candidateUserIds,
    1,
  );
  const existingMembership = existingMemberships[0];

  if (existingMembership) {
    const existingRole =
      existingMembership.role && isTeamInviteRole(existingMembership.role)
        ? existingMembership.role
        : "member";

    return {
      joined: false,
      alreadyMember: true,
      membershipRole: existingRole,
      team: { id: team.id, slug: team.slug, name: team.name },
    };
  }

  const insertError = await insertTeamMember(
    team.id,
    canonicalUserId,
    invite.role,
  );
  if (insertError) {
    if (isDuplicateMembershipError(insertError.message)) {
      return {
        joined: false,
        alreadyMember: true,
        membershipRole: invite.role,
        team: { id: team.id, slug: team.slug, name: team.name },
      };
    }
    throw errors.internal(
      `Gagal menerima undangan tim: ${insertError.message}`,
    );
  }

  return {
    joined: true,
    alreadyMember: false,
    membershipRole: invite.role,
    team: { id: team.id, slug: team.slug, name: team.name },
  };
}

export async function rejectTeamInvite(token: string) {
  const invite = await parseTeamInviteToken(token);
  return {
    rejected: true,
    message: "Undangan tim ditolak",
    team: { slug: invite.teamSlug, name: invite.teamName },
  };
}
