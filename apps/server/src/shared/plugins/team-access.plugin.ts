import { Elysia } from "elysia";
import { supabase } from "../clients/supabase";
import { errors } from "../errors/app-error";
import type { JWTPayload } from "../clients/jwt";
import { resolveCandidateUserIds } from "../clients/user-identity";
import { authenticateHeader } from "./auth.plugin";

export type TeamRole = "owner" | "pm" | "admin" | "member";

export const ROLE_PRIORITY: Record<TeamRole, number> = {
  owner: 4,
  pm: 3,
  admin: 2,
  member: 1,
};

function isTeamRole(role: string): role is TeamRole {
  return (
    role === "owner" || role === "pm" || role === "admin" || role === "member"
  );
}

export function resolveHighestRole(roles: string[]): TeamRole {
  const valid = roles.filter(isTeamRole);
  if (valid.length === 0) return "member";
  return valid.sort((a, b) => ROLE_PRIORITY[b] - ROLE_PRIORITY[a])[0];
}

export interface TeamAccessContext {
  teamId: string;
  teamSlug: string;
  userRole: TeamRole;
}

export async function resolveTeamAccessBySlug(
  teamSlug: string,
  user: JWTPayload,
): Promise<TeamAccessContext> {
  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id, owner_id")
    .ilike("slug", teamSlug)
    .maybeSingle<{ id: string; owner_id: string }>();

  if (teamError || !team) {
    throw errors.notFound("Tim tidak ditemukan");
  }

  const candidateUserIds = await resolveCandidateUserIds(user.sub, user.email);

  // Legacy teams may lack a team_members row for the owner; keep owner fallback.
  if (candidateUserIds.includes(team.owner_id)) {
    return { teamId: team.id, teamSlug, userRole: "owner" };
  }

  const { data: memberships, error: memberError } = await supabase
    .from("team_members")
    .select("role")
    .eq("team_id", team.id)
    .in("user_id", candidateUserIds)
    .returns<Array<{ role: string | null }>>();

  if (memberError) {
    throw errors.internal(`Gagal memeriksa akses tim: ${memberError.message}`);
  }

  if (!memberships || memberships.length === 0) {
    throw errors.forbidden("Anda tidak memiliki akses ke tim ini");
  }

  const userRole = resolveHighestRole(
    memberships.map((m) => m.role ?? "member"),
  );

  return { teamId: team.id, teamSlug, userRole };
}

export async function assertTeamAccessByTeamId(
  teamId: string,
  user: JWTPayload,
  allowedRoles?: TeamRole[],
): Promise<{ teamId: string; userRole: TeamRole }> {
  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id, owner_id")
    .eq("id", teamId)
    .maybeSingle<{ id: string; owner_id: string }>();

  if (teamError || !team) {
    throw errors.notFound("Tim tidak ditemukan");
  }

  const candidateUserIds = await resolveCandidateUserIds(user.sub, user.email);

  let userRole: TeamRole;
  // Legacy teams may lack a team_members row for the owner; keep owner fallback.
  if (candidateUserIds.includes(team.owner_id)) {
    userRole = "owner";
  } else {
    const { data: memberships, error: memberError } = await supabase
      .from("team_members")
      .select("role")
      .eq("team_id", team.id)
      .in("user_id", candidateUserIds)
      .returns<Array<{ role: string | null }>>();

    if (memberError) {
      throw errors.internal(
        `Gagal memeriksa akses tim: ${memberError.message}`,
      );
    }

    if (!memberships || memberships.length === 0) {
      throw errors.forbidden("Anda tidak memiliki akses ke tim ini");
    }

    userRole = resolveHighestRole(memberships.map((m) => m.role ?? "member"));
  }

  if (
    allowedRoles &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(userRole)
  ) {
    throw errors.forbidden("Anda tidak memiliki izin untuk aksi ini");
  }

  return { teamId: team.id, userRole };
}

export type TeamAccessOption = true | { roles?: TeamRole[] };

export const teamAccessPlugin = new Elysia({
  name: "team-access-plugin",
}).macro({
  teamAccess(options: TeamAccessOption) {
    return {
      async resolve({ headers, params }) {
        const currentUser = await authenticateHeader(headers.authorization);
        const teamSlug = (params as Record<string, string | undefined>)
          ?.teamSlug;

        if (!teamSlug) {
          throw errors.badRequest("Parameter teamSlug wajib diisi");
        }

        const access = await resolveTeamAccessBySlug(teamSlug, currentUser);

        if (
          options !== true &&
          options.roles &&
          options.roles.length > 0 &&
          !options.roles.includes(access.userRole)
        ) {
          throw errors.forbidden("Anda tidak memiliki izin untuk aksi ini");
        }

        return {
          currentUser,
          teamId: access.teamId,
          teamSlug: access.teamSlug,
          userRole: access.userRole,
        };
      },
    };
  },
});
