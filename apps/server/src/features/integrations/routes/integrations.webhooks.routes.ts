import { Elysia } from "elysia";
import { handleGitHubWebhook } from "../services/integrations.webhook.service";

export const integrationsWebhooksRoutes = new Elysia({
  prefix: "/webhooks",
  tags: ["Integrations"],
}).post(
  "/github",
  async ({ request }) => {
    // Skip Elysia JSON parsing so HMAC-SHA256 verification checks the exact raw payload bytes.
    const rawBody = await request.text();
    return handleGitHubWebhook({
      rawBody,
      eventName: request.headers.get("x-github-event") ?? "",
      deliveryId: request.headers.get("x-github-delivery") ?? "",
      signature: request.headers.get("x-hub-signature-256"),
    });
  },
  { parse: "none" },
);
