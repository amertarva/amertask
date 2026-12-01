import { t, type Static } from "elysia";

export type TeamInviteRole = "admin" | "member" | "pm";

export const CreateTeamBody = t.Object({
  slug: t.String({ minLength: 1 }),
  name: t.String({ minLength: 1 }),
  type: t.Optional(
    t.Union([
      t.Literal("konstruksi"),
      t.Literal("it"),
      t.Literal("tugas"),
    ]),
  ),
});

export const CreateInviteBody = t.Object({
  role: t.Optional(
    t.Union([t.Literal("member"), t.Literal("admin"), t.Literal("pm")]),
  ),
  expiresInHours: t.Optional(t.Number({ minimum: 1, maximum: 168 })),
});

export const InviteTokenBody = t.Object({
  token: t.String({ minLength: 1 }),
});

export const UpdateTeamSettingsBody = t.Object({
  name: t.Optional(t.String()),
  slug: t.Optional(t.String()),
  type: t.Optional(t.String()),
  startDate: t.Optional(t.String()),
  endDate: t.Optional(t.String()),
  projectManagerId: t.Optional(t.String()),
  company: t.Optional(t.String()),
  workArea: t.Optional(t.String()),
  description: t.Optional(t.String()),
  integrations: t.Optional(
    t.Object({
      githubRepo: t.Optional(t.String()),
      googleDocsUrl: t.Optional(t.String()),
      separateDocsEnabled: t.Optional(t.Boolean()),
      backlogDocs: t.Optional(t.String()),
      planningDocs: t.Optional(t.String()),
      executionDocs: t.Optional(t.String()),
      rDocs: t.Optional(t.String()),
      srsDocs: t.Optional(t.String()),
    }),
  ),
});

export type CreateTeamPayload = Static<typeof CreateTeamBody>;
export type CreateInvitePayload = Static<typeof CreateInviteBody>;
export type UpdateTeamSettingsInput = Static<typeof UpdateTeamSettingsBody>;

export interface TeamBasicRow {
  id: string;
  slug: string;
  name: string;
  avatar: string | null;
  type: string;
}

export interface TeamRow {
  id: string;
  slug: string;
  name: string;
  avatar: string | null;
  owner_id: string;
  type: string;
  start_date: string | null;
  end_date: string | null;
  company: string | null;
  work_area: string | null;
  description: string | null;
  github_repo: string | null;
  google_docs_url: string | null;
  separate_docs_enabled: boolean | null;
  backlog_docs: string | null;
  planning_docs: string | null;
  execution_docs: string | null;
  r_docs: string | null;
  srs_docs: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserTeamSummary {
  id: string;
  slug: string;
  name: string;
  avatar: string | null;
  type: string;
  role: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  initials: string;
  role: string;
  joinedAt: string;
}

export interface TeamStats {
  totalIssues: number;
  openIssues: number;
  inProgress: number;
  completed: number;
}

export interface TeamInviteData {
  teamId: string;
  teamSlug: string;
  teamName: string;
  role: TeamInviteRole;
  expiresAt: string | null;
}

export interface UpdateTeamSettingsDbPayload {
  name?: string;
  type?: string;
  start_date?: string | null;
  end_date?: string | null;
  company?: string | null;
  work_area?: string | null;
  description?: string | null;
  github_repo?: string | null;
  google_docs_url?: string | null;
  separate_docs_enabled?: boolean;
  backlog_docs?: string | null;
  planning_docs?: string | null;
  execution_docs?: string | null;
  r_docs?: string | null;
  srs_docs?: string | null;
}
