import { Elysia } from "elysia";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as AnalyticsModel from "../models/analytics.model";
import { getTeamAnalytics } from "../services/analytics.service";

export const analyticsRoutes = new Elysia({
  prefix: "/teams/:teamSlug/analytics",
  tags: ["Analytics"],
})
  .use(teamAccessPlugin)
  .get(
    "/",
    ({ teamId, query }) => getTeamAnalytics(teamId, query.from, query.to),
    {
      teamAccess: true,
      query: AnalyticsModel.AnalyticsQuery,
    },
  );
