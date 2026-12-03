import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as IntegrationsModel from "../models/integrations.model";
import {
  getIssueDevelopmentPanel,
  linkOrCreateIssueFromCommit,
  listTeamGitHubCommits,
  syncTeamGitHubCommits,
} from "../services/integrations.sync.service";
import {
  connectTeamGitHubRepo,
  disconnectTeamIntegration,
  getTeamIntegrationsOverview,
  listUserGitHubReposForTeam,
  sendTeamDiscordTest,
  updateTeamDiscordPreferences,
} from "../services/integrations.team.service";

export const integrationsTeamRoutes = new Elysia({ tags: ["Integrations"] })
  .use(authPlugin)
  .use(teamAccessPlugin)
  .get(
    "/teams/:teamSlug/integrations",
    ({ teamId }) => getTeamIntegrationsOverview(teamId),
    { teamAccess: true },
  )
  .get(
    "/teams/:teamSlug/integrations/github/repos",
    ({ currentUser }) =>
      listUserGitHubReposForTeam(currentUser.sub, currentUser.email),
    { teamAccess: { roles: ["owner", "admin", "pm"] } },
  )
  .put(
    "/teams/:teamSlug/integrations/github",
    ({ teamId, currentUser, body }) =>
      connectTeamGitHubRepo(teamId, currentUser.sub, currentUser.email, body),
    {
      teamAccess: { roles: ["owner", "admin", "pm"] },
      body: IntegrationsModel.ConnectGitHubRepoBody,
    },
  )
  .patch(
    "/teams/:teamSlug/integrations/discord",
    ({ teamId, body }) => updateTeamDiscordPreferences(teamId, body),
    {
      teamAccess: { roles: ["owner", "admin", "pm"] },
      body: IntegrationsModel.UpdateDiscordSettingsBody,
    },
  )
  .post(
    "/teams/:teamSlug/integrations/discord/test",
    ({ teamId, currentUser }) =>
      sendTeamDiscordTest(teamId, currentUser.name),
    { teamAccess: { roles: ["owner", "admin", "pm"] } },
  )
  .delete(
    "/teams/:teamSlug/integrations/:provider",
    ({ teamId, currentUser, params }) =>
      disconnectTeamIntegration(
        teamId,
        currentUser.sub,
        currentUser.email,
        params.provider,
      ),
    {
      teamAccess: { roles: ["owner", "admin", "pm"] },
      params: IntegrationsModel.ProviderParam,
    },
  )
  .post(
    "/teams/:teamSlug/integrations/github/sync",
    ({ teamId, currentUser, body }) =>
      syncTeamGitHubCommits(teamId, currentUser.sub, currentUser.email, body),
    {
      teamAccess: true,
      body: IntegrationsModel.SyncGitHubBody,
    },
  )
  .get(
    "/teams/:teamSlug/integrations/github/commits",
    ({ teamId, query }) =>
      listTeamGitHubCommits(
        teamId,
        query.filter ?? "all",
        query.limit ?? 30,
      ),
    {
      teamAccess: true,
      query: IntegrationsModel.ListCommitsQuery,
    },
  )
  .post(
    "/teams/:teamSlug/integrations/github/commits/:activityId/link",
    ({ teamId, currentUser, params, body }) =>
      linkOrCreateIssueFromCommit(teamId, currentUser, params.activityId, body),
    {
      teamAccess: true,
      body: IntegrationsModel.LinkCommitBody,
    },
  )
  .get(
    "/issues/:id/development",
    ({ params, currentUser }) =>
      getIssueDevelopmentPanel(params.id, currentUser),
    { auth: true },
  );
