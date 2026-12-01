import { Elysia } from "elysia";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as SrsModel from "../models/srs.model";
import {
  copySrsToGoogleDocs,
  getSrsGoogleDocsUrl,
  getSrsWithRequirements,
  upsertSrs,
} from "../services/srs.service";

export const srsRoutes = new Elysia({
  prefix: "/teams/:teamSlug/srs",
  tags: ["SRS"],
})
  .use(teamAccessPlugin)
  .get("/", ({ teamId }) => getSrsWithRequirements(teamId), {
    teamAccess: true,
  })
  .put(
    "/",
    ({ teamId, currentUser, body }) => upsertSrs(teamId, currentUser.sub, body),
    {
      teamAccess: true,
      body: SrsModel.UpsertSrsBody,
    },
  )
  .get("/google-docs", ({ teamId }) => getSrsGoogleDocsUrl(teamId), {
    teamAccess: true,
  })
  .post(
    "/google-docs/copy",
    ({ teamId, body }) => copySrsToGoogleDocs(teamId, body.googleDocsUrl),
    {
      teamAccess: true,
      body: SrsModel.CopySrsDocsBody,
    },
  );
