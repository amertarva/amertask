import { errors } from "../../../shared/errors/app-error";
import { resolveCandidateUserIds } from "../../../shared/clients/user-identity";
import {
  ROLE_PRIORITY,
  type TeamRole,
} from "../../../shared/plugins/team-access.plugin";
import type {
  CreateTeamPayload,
  TeamRow,
  TeamStats,
  UpdateTeamSettingsDbPayload,
  UpdateTeamSettingsInput,
  UserTeamSummary,
} from "../models/teams.model";
import {
  deleteTeamCascade,
  findMembershipsByUserIds,
  findOwnedTeamsByUserIds,
  findTeamById,
  findTeamBySlug,
  findTeamIdBySlug,
  findTeamIdentityById,
  findTeamsBasicByIds,
  findTriagedIssueStatuses,
  insertTeamWithCreator,
  updateTeamRow,
} from "../repositories/teams.repository";

function getRoleScore(role?: string | null): number {
  if (role && role in ROLE_PRIORITY) {
    return ROLE_PRIORITY[role as TeamRole];
  }
  return 1;
}

function formatTeamSettings(data: TeamRow) {
  return {
    id: data.id,
    teamId: data.id,
    name: data.name,
    slug: data.slug,
    type: data.type,
    startDate: data.start_date,
    endDate: data.end_date,
    projectManagerId: data.owner_id,
    company: data.company,
    workArea: data.work_area,
    description: data.description,
    integrations: {
      githubRepo: data.github_repo,
      googleDocsUrl: data.google_docs_url,
      separateDocsEnabled: data.separate_docs_enabled === true,
      backlogDocs: data.backlog_docs,
      planningDocs: data.planning_docs,
      executionDocs: data.execution_docs,
      rDocs: data.r_docs,
      srsDocs: data.srs_docs,
    },
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function getUserTeams(
  userId: string,
  email?: string,
): Promise<UserTeamSummary[]> {
  const candidateUserIds = await resolveCandidateUserIds(userId, email);

  const [memberships, ownedTeams] = await Promise.all([
    findMembershipsByUserIds(candidateUserIds),
    findOwnedTeamsByUserIds(candidateUserIds),
  ]);

  const roleByTeamId = new Map<string, string>();
  const memberTeamIds = Array.from(
    new Set(
      memberships
        .map((membership) => {
          if (!membership.team_id) return null;
          const currentRole = roleByTeamId.get(membership.team_id);
          const nextRole = membership.role || "member";
          if (!currentRole || getRoleScore(nextRole) > getRoleScore(currentRole)) {
            roleByTeamId.set(membership.team_id, nextRole);
          }
          return membership.team_id;
        })
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const memberTeams = await findTeamsBasicByIds(memberTeamIds);
  const teamMap = new Map<string, UserTeamSummary>();

  for (const team of memberTeams) {
    teamMap.set(team.id, {
      ...team,
      role: roleByTeamId.get(team.id) || "member",
    });
  }

  for (const team of ownedTeams) {
    const existing = teamMap.get(team.id);
    if (existing) {
      // Preserve explicit membership role (e.g. pm) when a team_members row exists.
      teamMap.set(team.id, { ...existing, ...team, role: existing.role });
    } else {
      // Legacy teams may lack a team_members row for the owner; keep owner fallback.
      teamMap.set(team.id, { ...team, role: "owner" });
    }
  }

  return Array.from(teamMap.values()).sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""), "id", {
      sensitivity: "base",
    }),
  );
}

export async function getTeamBySlug(slug: string): Promise<TeamRow> {
  const team = await findTeamBySlug(slug);
  if (!team) {
    throw errors.notFound("Tim tidak ditemukan");
  }
  return team;
}

export async function getTeamStats(teamId: string): Promise<TeamStats> {
  const rows = await findTriagedIssueStatuses(teamId);
  return {
    totalIssues: rows.length,
    openIssues: rows.filter((i) => ["backlog", "todo", "bug"].includes(i.status))
      .length,
    inProgress: rows.filter((i) => i.status === "in_progress").length,
    completed: rows.filter((i) => i.status === "done").length,
  };
}

export async function getTeamWithStats(slug: string) {
  const team = await getTeamBySlug(slug);
  const stats = await getTeamStats(team.id);
  return { ...team, stats };
}

export async function createTeam(
  userId: string,
  payload: CreateTeamPayload,
): Promise<TeamRow> {
  const existingId = await findTeamIdBySlug(payload.slug);
  if (existingId) {
    throw errors.conflict("Slug tim sudah digunakan");
  }

  return insertTeamWithCreator({
    slug: payload.slug.toUpperCase(),
    name: payload.name,
    type: payload.type || "tugas",
    ownerId: userId,
  });
}

export async function getTeamSettings(teamId: string) {
  const team = await findTeamById(teamId);
  if (!team) {
    throw errors.notFound("Tim tidak ditemukan");
  }
  return formatTeamSettings(team);
}

export async function updateTeamSettings(
  teamId: string,
  body: UpdateTeamSettingsInput,
) {
  const updates: UpdateTeamSettingsDbPayload = {};

  if (body.name) updates.name = body.name;
  if (body.type) updates.type = body.type;
  if (body.startDate !== undefined) updates.start_date = body.startDate;
  if (body.endDate !== undefined) updates.end_date = body.endDate;
  if (body.company !== undefined) updates.company = body.company;
  if (body.workArea !== undefined) updates.work_area = body.workArea;
  if (body.description !== undefined) updates.description = body.description;
  if (body.integrations?.githubRepo !== undefined)
    updates.github_repo = body.integrations.githubRepo;
  if (body.integrations?.googleDocsUrl !== undefined)
    updates.google_docs_url = body.integrations.googleDocsUrl;
  if (body.integrations?.separateDocsEnabled !== undefined)
    updates.separate_docs_enabled = body.integrations.separateDocsEnabled;
  if (body.integrations?.backlogDocs !== undefined)
    updates.backlog_docs = body.integrations.backlogDocs;
  if (body.integrations?.planningDocs !== undefined)
    updates.planning_docs = body.integrations.planningDocs;
  if (body.integrations?.executionDocs !== undefined)
    updates.execution_docs = body.integrations.executionDocs;
  if (body.integrations?.rDocs !== undefined)
    updates.r_docs = body.integrations.rDocs;
  if (body.integrations?.srsDocs !== undefined)
    updates.srs_docs = body.integrations.srsDocs;

  const updated = await updateTeamRow(teamId, updates);
  return formatTeamSettings(updated);
}

export async function deleteTeam(teamId: string) {
  const existingTeam = await findTeamIdentityById(teamId);
  if (!existingTeam) {
    throw errors.notFound("Proyek tidak ditemukan");
  }

  await deleteTeamCascade(teamId);

  return {
    success: true,
    message: "Proyek berhasil dihapus",
    project: {
      id: existingTeam.id,
      slug: existingTeam.slug,
      name: existingTeam.name,
    },
  };
}

export async function getTeamNameById(teamId: string): Promise<string> {
  const team = await findTeamIdentityById(teamId);
  if (!team) {
    throw errors.notFound("Tim tidak ditemukan");
  }
  return team.name;
}
