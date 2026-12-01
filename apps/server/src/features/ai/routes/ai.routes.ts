import { Elysia } from "elysia";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as AiModel from "../models/ai.model";
import {
  generateRequirementsDraft,
  generateSrsSectionDraft,
} from "../services/ai.service";

export const aiRoutes = new Elysia({
  prefix: "/teams/:teamSlug",
  tags: ["AI"],
})
  .use(teamAccessPlugin)
  .post(
    "/requirements/ai-generate",
    ({ teamId, body }) => generateRequirementsDraft(teamId, body),
    {
      teamAccess: true,
      body: AiModel.GenerateRequirementsBody,
    },
  )
  .post(
    "/srs/ai-generate-section",
    ({ teamId, body }) => generateSrsSectionDraft(teamId, body.section),
    {
      teamAccess: true,
      body: AiModel.GenerateSrsSectionBody,
    },
  );
