import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as IssuesModel from "../models/issues.model";
import {
  createIssue,
  deleteIssue,
  getIssueById,
  listIssues,
  updateIssue,
} from "../services/issues.service";

export const issuesRoutes = new Elysia({ tags: ["Issues"] })
  .use(authPlugin)
  .use(teamAccessPlugin)
  .group("/teams/:teamSlug/issues", (app) =>
    app
      .get("/", ({ teamId, query }) => listIssues(teamId, query), {
        teamAccess: true,
        query: IssuesModel.ListIssuesQuery,
      })
      .post(
        "/",
        ({ teamId, currentUser, body }) =>
          createIssue(teamId, currentUser.sub, body),
        {
          teamAccess: true,
          body: IssuesModel.CreateIssueBody,
        },
      ),
  )
  .group("/issues/:id", (app) =>
    app
      .get(
        "/",
        ({ params, currentUser }) => getIssueById(params.id, currentUser),
        { auth: true },
      )
      .patch(
        "/",
        ({ params, body, currentUser }) =>
          updateIssue(params.id, body, currentUser),
        {
          auth: true,
          body: IssuesModel.UpdateIssueBody,
        },
      )
      .delete(
        "/",
        ({ params, currentUser }) => deleteIssue(params.id, currentUser),
        { auth: true },
      ),
  );
