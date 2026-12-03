import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { errorPlugin } from "./shared/plugins/error.plugin";
import { getSupabaseHealth } from "./shared/clients/supabase";
import { featureRoutes } from "./features";

const allowedOrigins = (process.env.FRONTEND_URL ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (allowedOrigins.length === 0) {
  console.warn(
    "[cors] FRONTEND_URL belum di-set. CORS origin akan diblokir sampai env diisi.",
  );
}

function getHealthStatus() {
  const supabaseHealth = getSupabaseHealth();

  return {
    status: supabaseHealth.configured ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    runtime:
      typeof Bun !== "undefined" ? `bun ${Bun.version}` : process.version,
    services: {
      supabase: supabaseHealth.configured ? "ok" : "misconfigured",
    },
    checks: {
      jwtSecret:
        typeof process.env.JWT_SECRET === "string" &&
        process.env.JWT_SECRET.length >= 32,
      frontendUrl: Boolean(process.env.FRONTEND_URL),
    },
    ...(process.env.NODE_ENV !== "production" && {
      diagnostics: {
        missingEnv: supabaseHealth.missing,
      },
    }),
  };
}

export const app = new Elysia()
  .use(errorPlugin)
  .use(
    cors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : false,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    }),
  )
  .use(
    swagger({
      path: "/docs",
      documentation: {
        info: {
          title: "Amertask API",
          version: "1.1.0",
          description: "Backend API untuk Amertask - Project Management System",
        },
        tags: [
          { name: "Auth", description: "Authentication endpoints" },
          { name: "Users", description: "User management" },
          { name: "Teams", description: "Team management" },
          { name: "Issues", description: "Issue tracking" },
          { name: "Triage", description: "Issue triage" },
          { name: "Planning", description: "Issue and standalone planning" },
          { name: "Scheduling", description: "Dependency graph and CPM scheduling" },
          { name: "AI", description: "AI generation for requirements and SRS" },
          { name: "Requirements", description: "FR/NFR requirements management" },
          { name: "SRS", description: "SRS document management" },
          { name: "Export", description: "Google Docs document export" },
          { name: "Inbox", description: "Notifications" },
          { name: "Integrations", description: "GitHub Jira-style sync and Discord notifications" },
          { name: "Analytics", description: "Analytics & reporting" },
        ],
      },
    }),
  )
  .get("/", () => ({
    message: "Amertask API",
    version: "1.1.0",
    status: "running",
  }))
  .get("/ping", () => "pong")
  .get("/health", getHealthStatus)
  .use(featureRoutes);

export type App = typeof app;

export default app;
