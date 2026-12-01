import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as TriageModel from "../models/triage.model";
import {
  acceptIssue,
  declineIssue,
  listUntriagedIssues,
} from "../services/triage.service";

export const triageRoutes = new Elysia({ tags: ["Triage"] })
  .use(authPlugin)
  .use(teamAccessPlugin)
  .get(
    "/teams/:teamSlug/triage",
    ({ teamId }) => listUntriagedIssues(teamId),
    { teamAccess: true },
  )
  .post(
    "/triage/:id/accept",
    ({ currentUser, params, body }) =>
      acceptIssue(params.id, currentUser, body ?? undefined),
    {
      auth: true,
      body: TriageModel.AcceptTriageBody,
    },
  )
  .post(
    "/triage/:id/decline",
    ({ currentUser, params, body }) =>
      declineIssue(params.id, currentUser, body?.reason),
    {
      auth: true,
      body: TriageModel.DeclineTriageBody,
    },
  );
