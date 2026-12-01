import { t, type Static } from "elysia";

export const ExportDocsBody = t.Object({
  type: t.Union([
    t.Literal("planning"),
    t.Literal("backlog"),
    t.Literal("execution"),
    t.Literal("requirements"),
    t.Literal("srs"),
  ]),
});

export type ExportDocsPayload = Static<typeof ExportDocsBody>;
export type ExportType = ExportDocsPayload["type"];

export interface TeamExportContext {
  id: string;
  slug: string;
  name: string;
  googleDocsUrl: string | null;
  separateDocsEnabled: boolean;
  backlogDocsUrl: string | null;
  planningDocsUrl: string | null;
  executionDocsUrl: string | null;
  rDocsUrl: string | null;
  srsDocsUrl: string | null;
}

export interface RawIssueUser {
  id: string;
  name: string;
  initials?: string | null;
}

export type RawIssueUserRelation = RawIssueUser | RawIssueUser[] | null;

export interface RawIssueRow {
  id: string;
  number: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  updated_at: string | null;
  created_at: string | null;
  assignee: RawIssueUserRelation;
  created_by: RawIssueUserRelation;
  triage?: { reason?: string | null } | Array<{ reason?: string | null }> | null;
  planning?: {
    plan_info?: string | null;
    target_user?: string | null;
    start_date?: string | null;
    due_date?: string | null;
    estimated_hours?: number | null;
  } | null;
}

export interface StandalonePlanningRow {
  id: string;
  number: number;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  plan_info: string | null;
  assignee: RawIssueUserRelation;
}

export interface RawRequirementRow {
  id: string;
  type: "FR" | "NFR";
  description: string;
  priority: string;
  acceptance_criteria: string | null;
  nfr_category: string | null;
  created_at: string;
  issue?: { id: string; number: number; title: string } | null;
}
