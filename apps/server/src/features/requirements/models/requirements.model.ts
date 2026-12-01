import { t, type Static } from "elysia";

export const ListRequirementsQuery = t.Object({
  type: t.Optional(t.Union([t.Literal("FR"), t.Literal("NFR")])),
});

export const CreateRequirementBody = t.Object({
  type: t.Union([t.Literal("FR"), t.Literal("NFR")]),
  description: t.String({ minLength: 10 }),
  issueId: t.Optional(t.String()),
  priority: t.Optional(
    t.Union([
      t.Literal("MUST"),
      t.Literal("SHOULD"),
      t.Literal("COULD"),
      t.Literal("WONT"),
    ]),
  ),
  nfrCategory: t.Optional(t.String()),
  acceptanceCriteria: t.Optional(t.String()),
});

export const UpdateRequirementBody = t.Object({
  description: t.Optional(t.String()),
  priority: t.Optional(
    t.Union([
      t.Literal("MUST"),
      t.Literal("SHOULD"),
      t.Literal("COULD"),
      t.Literal("WONT"),
    ]),
  ),
  nfrCategory: t.Optional(t.String()),
  acceptanceCriteria: t.Optional(t.String()),
  issueId: t.Optional(t.String()),
});

export const CopyRequirementsDocsBody = t.Object({
  googleDocsUrl: t.Optional(t.String()),
});

export type CreateRequirementPayload = Static<typeof CreateRequirementBody>;
export type UpdateRequirementPayload = Static<typeof UpdateRequirementBody>;

export interface RequirementRow {
  id: string;
  team_id: string;
  issue_id: string | null;
  type: "FR" | "NFR";
  code: string;
  description: string;
  priority: "MUST" | "SHOULD" | "COULD" | "WONT";
  nfr_category: string | null;
  acceptance_criteria: string | null;
  created_by_id: string | null;
  created_at: string;
  updated_at: string;
  issue?: { number: number; title: string } | null;
}

export interface Requirement {
  id: string;
  teamId: string;
  issueId: string | null;
  type: "FR" | "NFR";
  code: string;
  description: string;
  priority: "MUST" | "SHOULD" | "COULD" | "WONT";
  nfrCategory: string | null;
  acceptanceCriteria: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  issue?: { number: number; title: string } | null;
  createdBy?: { name: string; initials: string } | null;
}
