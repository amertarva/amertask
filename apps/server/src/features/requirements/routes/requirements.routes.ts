import { Elysia } from "elysia";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as RequirementsModel from "../models/requirements.model";
import {
  copyRequirementsToGoogleDocs,
  createRequirement,
  deleteRequirement,
  getRequirementsGoogleDocsUrl,
  listRequirements,
  updateRequirement,
} from "../services/requirements.service";

export const requirementsRoutes = new Elysia({
  prefix: "/teams/:teamSlug/requirements",
  tags: ["Requirements"],
})
  .use(teamAccessPlugin)
  .get(
    "/",
    async ({ teamId, query }) => {
      const data = await listRequirements(teamId, query.type);
      return {
        fr: data.filter((r) => r.type === "FR"),
        nfr: data.filter((r) => r.type === "NFR"),
        total: data.length,
      };
    },
    {
      teamAccess: true,
      query: RequirementsModel.ListRequirementsQuery,
    },
  )
  .post(
    "/",
    ({ teamId, currentUser, body }) =>
      createRequirement(teamId, currentUser.sub, body),
    {
      teamAccess: true,
      body: RequirementsModel.CreateRequirementBody,
    },
  )
  .get(
    "/google-docs",
    ({ teamId }) => getRequirementsGoogleDocsUrl(teamId),
    { teamAccess: true },
  )
  .post(
    "/google-docs/copy",
    ({ teamId, body }) =>
      copyRequirementsToGoogleDocs(teamId, body.googleDocsUrl),
    {
      teamAccess: true,
      body: RequirementsModel.CopyRequirementsDocsBody,
    },
  )
  .patch(
    "/:id",
    ({ teamId, params, body }) => updateRequirement(teamId, params.id, body),
    {
      teamAccess: true,
      body: RequirementsModel.UpdateRequirementBody,
    },
  )
  .delete(
    "/:id",
    ({ teamId, params }) => deleteRequirement(teamId, params.id),
    { teamAccess: true },
  );
