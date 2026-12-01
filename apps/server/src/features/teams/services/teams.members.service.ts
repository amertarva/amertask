import { errors } from "../../../shared/errors/app-error";
import {
  resolveCandidateUserIds,
  resolveExistingUserId,
} from "../../../shared/clients/user-identity";
import type { TeamRole } from "../../../shared/plugins/team-access.plugin";
import type { TeamMember } from "../models/teams.model";
import {
  deleteTeamMembersByUserIds,
  findTeamIdentityById,
  findTeamMemberWithUser,
  findTeamMembersWithUser,
  findTeamMembershipsForUsers,
  type MemberUserRow,
  type MembershipWithUserRow,
} from "../repositories/teams.repository";

export async function getTeamMembers(teamId: string): Promise<TeamMember[]> {
  const rows = await findTeamMembersWithUser(teamId);
  return rows
    .filter(
      (member): member is MembershipWithUserRow & { user: MemberUserRow } =>
        Boolean(member.user),
    )
    .map((member) => ({
      ...member.user,
      role: member.role || "member",
      joinedAt: member.joined_at,
    }));
}

export async function getTeamMemberDetail(
  teamId: string,
  memberUserId: string,
): Promise<TeamMember> {
  const normalizedMemberUserId = memberUserId.trim();
  if (!normalizedMemberUserId) {
    throw errors.badRequest("Member tidak valid");
  }

  const membership = await findTeamMemberWithUser(
    teamId,
    normalizedMemberUserId,
  );
  if (!membership?.user) {
    throw errors.notFound("Anggota tim tidak ditemukan");
  }

  return {
    ...membership.user,
    role: membership.role || "member",
    joinedAt: membership.joined_at,
  };
}

export async function removeTeamMember(params: {
  teamId: string;
  requesterRole: TeamRole;
  requesterUserId: string;
  requesterEmail?: string;
  memberUserId: string;
}) {
  const memberUserId = params.memberUserId.trim();
  if (!memberUserId) {
    throw errors.badRequest("Member yang akan dikeluarkan tidak valid");
  }

  const team = await findTeamIdentityById(params.teamId);
  if (!team) {
    throw errors.notFound("Tim tidak ditemukan");
  }

  if (team.owner_id === memberUserId) {
    throw errors.forbidden("Owner tim tidak dapat dikeluarkan");
  }

  const canonicalRequesterId = await resolveExistingUserId(
    params.requesterUserId,
    params.requesterEmail,
  );
  const requesterCandidateIds = await resolveCandidateUserIds(
    canonicalRequesterId,
    params.requesterEmail,
  );
  if (!requesterCandidateIds.includes(canonicalRequesterId)) {
    requesterCandidateIds.push(canonicalRequesterId);
  }

  if (requesterCandidateIds.includes(memberUserId)) {
    throw errors.badRequest("Gunakan fitur keluar dari tim untuk akun sendiri");
  }

  const targetMembership = await findTeamMemberWithUser(
    params.teamId,
    memberUserId,
  );
  if (!targetMembership) {
    throw errors.notFound("Anggota tim tidak ditemukan");
  }

  const targetRole = String(targetMembership.role || "member").toLowerCase();
  if (params.requesterRole !== "owner" && targetRole !== "member") {
    throw errors.forbidden("Hanya owner yang dapat mengeluarkan admin/pm");
  }

  await deleteTeamMembersByUserIds(params.teamId, [memberUserId]);

  return {
    success: true,
    message: "Anggota berhasil dikeluarkan",
    removed: true,
    teamId: params.teamId,
    member: {
      id: memberUserId,
      role: targetMembership.role || "member",
      name: targetMembership.user?.name || null,
      email: targetMembership.user?.email || null,
    },
  };
}

export async function leaveTeam(params: {
  teamId: string;
  userRole: TeamRole;
  userId: string;
  email?: string;
}) {
  if (params.userRole === "owner") {
    throw errors.forbidden(
      "Owner tim tidak dapat keluar. Alihkan owner terlebih dahulu.",
    );
  }

  const canonicalUserId = await resolveExistingUserId(
    params.userId,
    params.email,
  );
  const candidateUserIds = await resolveCandidateUserIds(
    canonicalUserId,
    params.email,
  );
  if (!candidateUserIds.includes(canonicalUserId)) {
    candidateUserIds.push(canonicalUserId);
  }

  const memberships = await findTeamMembershipsForUsers(
    params.teamId,
    candidateUserIds,
  );
  if (memberships.length === 0) {
    throw errors.notFound("Anda bukan anggota tim ini");
  }

  await deleteTeamMembersByUserIds(params.teamId, candidateUserIds);

  return {
    success: true,
    message: "Berhasil keluar dari tim",
    left: true,
    teamId: params.teamId,
    userId: canonicalUserId,
    removedMemberships: memberships.length,
  };
}
