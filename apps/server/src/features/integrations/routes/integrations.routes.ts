import { Elysia } from "elysia";
import { integrationsAccountsRoutes } from "./integrations.accounts.routes";
import { integrationsTeamRoutes } from "./integrations.team.routes";
import { integrationsWebhooksRoutes } from "./integrations.webhooks.routes";

export const integrationsRoutes = new Elysia({ name: "integrations-routes" })
  .use(integrationsAccountsRoutes)
  .use(integrationsTeamRoutes)
  .use(integrationsWebhooksRoutes);
