import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as TeamsModel from "../models/teams.model";
import {
  createTeam,
  deleteTeam,
  getTeamSettings,
  getTeamWithStats,
  getUserTeams,
  updateTeamSettings,
} from "../services/teams.service";
import {
  getTeamMemberDetail,
  getTeamMembers,
  leaveTeam,
  removeTeamMember,
} from "../services/teams.members.service";
import {
  acceptTeamInvite,
  createTeamInviteLink,
  previewTeamInvite,
  rejectTeamInvite,
} from "../services/teams.invite.service";

export const teamsRoutes = new Elysia({ prefix: "/teams", tags: ["Teams"] })
  .use(authPlugin)
  .use(teamAccessPlugin)
  .get(
    "/",
    // Return array directly to preserve frontend contract.
    ({ currentUser }) => getUserTeams(currentUser.sub, currentUser.email),
    { auth: true },
  )
  .post(
    "/",
    ({ currentUser, body }) => createTeam(currentUser.sub, body),
    {
      auth: true,
      body: TeamsModel.CreateTeamBody,
    },
  )
  // Static /invitations/* routes must stay registered before dynamic /:teamSlug.
  .post(
    "/invitations/preview",
    ({ currentUser, body }) =>
      previewTeamInvite(body.token, currentUser.sub, currentUser.email),
    {
      auth: true,
      body: TeamsModel.InviteTokenBody,
    },
  )
  .post(
    "/invitations/accept",
    ({ currentUser, body }) =>
      acceptTeamInvite(body.token, currentUser.sub, currentUser.email),
    {
      auth: true,
      body: TeamsModel.InviteTokenBody,
    },
  )
  .post(
    "/invitations/reject",
    ({ body }) => rejectTeamInvite(body.token),
    {
      auth: true,
      body: TeamsModel.InviteTokenBody,
    },
  )
  .get(
    "/:teamSlug",
    ({ params }) => getTeamWithStats(params.teamSlug),
    { teamAccess: true },
  )
  .delete(
    "/:teamSlug",
    ({ teamId }) => deleteTeam(teamId),
    { teamAccess: { roles: ["owner"] } },
  )
  .get(
    "/:teamSlug/settings",
    ({ teamId }) => getTeamSettings(teamId),
    { teamAccess: true },
  )
  .patch(
    "/:teamSlug/settings",
    ({ teamId, body }) => updateTeamSettings(teamId, body),
    {
      teamAccess: { roles: ["owner", "admin", "pm"] },
      body: TeamsModel.UpdateTeamSettingsBody,
    },
  )
  .get(
    "/:teamSlug/members",
    async ({ teamId }) => ({ members: await getTeamMembers(teamId) }),
    { teamAccess: true },
  )
  .get(
    "/:teamSlug/members/:memberId",
    async ({ teamId, params }) => ({
      member: await getTeamMemberDetail(teamId, params.memberId),
    }),
    { teamAccess: true },
  )
  .delete(
    "/:teamSlug/members/:memberId",
    ({ teamId, userRole, currentUser, params }) =>
      removeTeamMember({
        teamId,
        requesterRole: userRole,
        requesterUserId: currentUser.sub,
        requesterEmail: currentUser.email,
        memberUserId: params.memberId,
      }),
    { teamAccess: { roles: ["owner", "admin", "pm"] } },
  )
  .post(
    "/:teamSlug/leave",
    ({ teamId, userRole, currentUser }) =>
      leaveTeam({
        teamId,
        userRole,
        userId: currentUser.sub,
        email: currentUser.email,
      }),
    { teamAccess: true },
  )
  .post(
    "/:teamSlug/invite",
    ({ teamId, currentUser, body }) =>
      createTeamInviteLink({
        teamId,
        inviterId: currentUser.sub,
        inviterEmail: currentUser.email,
        inviterName: currentUser.name,
        role: body.role,
        expiresInHours: body.expiresInHours,
      }),
    {
      teamAccess: { roles: ["owner", "admin", "pm"] },
      body: TeamsModel.CreateInviteBody,
    },
  );
