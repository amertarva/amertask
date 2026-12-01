import { describe, expect, it } from "bun:test";
import { Elysia } from "elysia";
import { errorPlugin } from "../src/shared/plugins/error.plugin";
import { authPlugin } from "../src/shared/plugins/auth.plugin";
import { signJWT } from "../src/shared/clients/jwt";
import { app } from "../src/app";
import { GET as vercelGet } from "../api/index";

describe("authPlugin and core server invariants", () => {
  it("isolates currentUser across concurrent requests with different JWTs", async () => {
    const testApp = new Elysia()
      .use(errorPlugin)
      .use(authPlugin)
      .get(
        "/whoami",
        async ({ currentUser }) => {
          await Bun.sleep(25);
          return { sub: currentUser.sub, email: currentUser.email };
        },
        { auth: true },
      );

    const [tokenA, tokenB] = await Promise.all([
      signJWT({ sub: "user-a", email: "a@example.com", name: "User A" }, "5m"),
      signJWT({ sub: "user-b", email: "b@example.com", name: "User B" }, "5m"),
    ]);

    const [resA, resB] = await Promise.all([
      testApp.handle(
        new Request("http://localhost/whoami", {
          headers: { Authorization: `Bearer ${tokenA}` },
        }),
      ),
      testApp.handle(
        new Request("http://localhost/whoami", {
          headers: { Authorization: `Bearer ${tokenB}` },
        }),
      ),
    ]);

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);
    expect(await resA.json()).toEqual({
      sub: "user-a",
      email: "a@example.com",
    });
    expect(await resB.json()).toEqual({
      sub: "user-b",
      email: "b@example.com",
    });
  });

  it("rejects missing and invalid bearer tokens with structured 401 JSON", async () => {
    const missingRes = await app.handle(new Request("http://localhost/users/me"));
    expect(missingRes.status).toBe(401);
    const missingBody = (await missingRes.json()) as {
      error: string;
      statusCode: number;
    };
    expect(missingBody.error).toBe("UNAUTHORIZED");
    expect(missingBody.statusCode).toBe(401);

    const invalidRes = await app.handle(
      new Request("http://localhost/users/me", {
        headers: { Authorization: "Bearer invalid.jwt.token" },
      }),
    );
    expect(invalidRes.status).toBe(401);
    const invalidBody = (await invalidRes.json()) as {
      error: string;
      statusCode: number;
    };
    expect(invalidBody.error).toBe("UNAUTHORIZED");
    expect(invalidBody.statusCode).toBe(401);
  });

  it("returns structured 404 JSON from global errorPlugin for unknown routes", async () => {
    const res = await app.handle(
      new Request("http://localhost/route-that-does-not-exist"),
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: "NOT_FOUND",
      message: "Endpoint tidak ditemukan",
      statusCode: 404,
    });
  });

  it("handles Vercel serverless adapter requests cleanly", async () => {
    const pingRes = await vercelGet(new Request("https://api.example.com/ping"));
    expect(pingRes.status).toBe(200);
    expect(await pingRes.text()).toBe("pong");

    const nodeLikeRes = await vercelGet({
      url: "/health",
      method: "GET",
      headers: { host: "api.example.com" },
    });
    expect(nodeLikeRes.status).toBe(200);
    const health = (await nodeLikeRes.json()) as { status: string };
    expect(["ok", "degraded"]).toContain(health.status);
  });
});
