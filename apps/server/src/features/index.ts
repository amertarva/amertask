import { Elysia } from "elysia";
import { aiRoutes } from "./ai";
import { analyticsRoutes } from "./analytics";
import { authRoutes } from "./auth";
import { exportRoutes } from "./export";
import { inboxRoutes } from "./inbox";
import { integrationsRoutes } from "./integrations";
import { issuesRoutes } from "./issues";
import { planningRoutes } from "./planning";
import { requirementsRoutes } from "./requirements";
import { schedulingRoutes } from "./scheduling";
import { srsRoutes } from "./srs";
import { teamsRoutes } from "./teams";
import { triageRoutes } from "./triage";
import { usersRoutes } from "./users";

export const featureRoutes = new Elysia({ name: "feature-routes" })
  .use(aiRoutes)
  .use(authRoutes)
  .use(usersRoutes)
  .use(teamsRoutes)
  .use(issuesRoutes)
  .use(triageRoutes)
  .use(planningRoutes)
  .use(schedulingRoutes)
  .use(requirementsRoutes)
  .use(srsRoutes)
  .use(exportRoutes)
  .use(inboxRoutes)
  .use(integrationsRoutes)
  .use(analyticsRoutes);

