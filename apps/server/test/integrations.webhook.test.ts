import { createHmac } from "node:crypto";
import { describe, expect, it } from "bun:test";
import { app } from "../src/app";
import { buildDiscordActivityPayload } from "../src/shared/integrations/discord";
import { verifyGitHubWebhookSignature } from "../src/shared/integrations/github";

describe("github webhook security and discord mentions", () => {
  it("verifies valid HMAC-SHA256 webhook signatures and rejects tampered payloads", () => {
    const secret = "amertask-test-secret";
    const rawBody = JSON.stringify({ ref: "refs/heads/main", commits: [] });
    const digest = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

    expect(verifyGitHubWebhookSignature(rawBody, `sha256=${digest}`, secret)).toBe(true);
    expect(verifyGitHubWebhookSignature(`${rawBody} `, `sha256=${digest}`, secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(rawBody, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(rawBody, null, secret)).toBe(false);
  });

  it("handles ping event on /webhooks/github with raw body parsing", async () => {
    const response = await app.handle(
      new Request("http://localhost/webhooks/github", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-github-event": "ping",
          "x-github-delivery": "delivery-ping-1",
        },
        body: JSON.stringify({ zen: "Keep it logically awesome." }),
      }),
    );

    expect(response.status).toBe(200);
    const json = (await response.json()) as { ok: boolean; event: string };
    expect(json.ok).toBe(true);
    expect(json.event).toBe("ping");
  });

  it("rejects missing github delivery headers with 400", async () => {
    const response = await app.handle(
      new Request("http://localhost/webhooks/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
    );

    expect(response.status).toBe(400);
  });

  it("builds Discord payload tagging all valid team member snowflakes safely", () => {
    const payload = buildDiscordActivityPayload({
      teamName: "Amertask Core",
      teamSlug: "AMER",
      actorName: "Budi",
      eventLabel: "mendorong 1 commit ke GitHub",
      title: "TASK-12 tambah halaman integrasi",
      issueKeys: ["TASK-12"],
      branchName: "feat/TASK-12-integrations",
      statusTransition: "TASK-12: todo -> in_review",
      loggedHours: 2.5,
      mentionDiscordIds: [
        "123456789012345678",
        "987654321098765432",
        "123456789012345678",
        "invalid-id",
      ],
    });

    expect(payload.content).toContain("<@123456789012345678>");
    expect(payload.content).toContain("<@987654321098765432>");
    expect(payload.allowed_mentions.parse).toEqual([]);
    expect(payload.allowed_mentions.users).toEqual([
      "123456789012345678",
      "987654321098765432",
    ]);
    expect(payload.embeds?.[0]?.fields?.length).toBe(4);
  });
});
