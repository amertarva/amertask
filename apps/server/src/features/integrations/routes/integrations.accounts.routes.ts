import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import * as IntegrationsModel from "../models/integrations.model";
import {
  buildOAuthAuthorizeUrl,
  disconnectUserAccount,
  getUserAccountsStatus,
  handleOAuthCallback,
} from "../services/integrations.oauth.service";

export const integrationsAccountsRoutes = new Elysia({
  prefix: "/integrations",
  tags: ["Integrations"],
})
  .use(authPlugin)
  .get(
    "/accounts",
    ({ currentUser }) =>
      getUserAccountsStatus(currentUser.sub, currentUser.email),
    { auth: true },
  )
  .get(
    "/:provider/authorize",
    ({ currentUser, params, query }) =>
      buildOAuthAuthorizeUrl({
        provider: params.provider,
        user: currentUser,
        scope: query.scope,
        teamSlug: query.teamSlug,
      }),
    {
      auth: true,
      params: IntegrationsModel.ProviderParam,
      query: IntegrationsModel.AuthorizeQuery,
    },
  )
  .get(
    "/:provider/callback",
    async ({ params, query, redirect }) => {
      const targetUrl = await handleOAuthCallback({
        provider: params.provider,
        code: query.code,
        state: query.state,
        error: query.error,
        errorDescription: query.error_description,
      });
      return redirect(targetUrl, 302);
    },
    {
      params: IntegrationsModel.ProviderParam,
      query: IntegrationsModel.OAuthCallbackQuery,
    },
  )
  .delete(
    "/accounts/:provider",
    ({ currentUser, params }) =>
      disconnectUserAccount(
        currentUser.sub,
        currentUser.email,
        params.provider,
      ),
    {
      auth: true,
      params: IntegrationsModel.ProviderParam,
    },
  );
