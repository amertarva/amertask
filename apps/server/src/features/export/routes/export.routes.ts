import { Elysia } from "elysia";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as ExportModel from "../models/export.model";
import { exportTeamDocs } from "../services/export.service";

export const exportRoutes = new Elysia({
  prefix: "/teams/:teamSlug/export",
  tags: ["Export"],
})
  .use(teamAccessPlugin)
  .post(
    "/docs",
    ({ teamId, body }) => exportTeamDocs({ teamId, type: body.type }),
    {
      teamAccess: true,
      body: ExportModel.ExportDocsBody,
    },
  );
