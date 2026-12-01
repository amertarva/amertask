import { t, type Static } from "elysia";

export type SrsSection =
  | "purpose"
  | "scope"
  | "glossary"
  | "productPerspective"
  | "productFunctions"
  | "userCharacteristics"
  | "generalConstraints"
  | "uiRequirements"
  | "hardwareInterface"
  | "softwareInterface"
  | "commInterface";

export const GenerateRequirementsBody = t.Object({
  issueTitle: t.String(),
  issueDescription: t.Optional(t.String()),
  role: t.Optional(t.String()),
});

export const GenerateSrsSectionBody = t.Object({
  section: t.String(),
});

export type GenerateRequirementsPayload = Static<
  typeof GenerateRequirementsBody
>;
export type GenerateSrsSectionPayload = Static<typeof GenerateSrsSectionBody>;

export interface GenerateRequirementsResult {
  fr: Array<{
    description: string;
    priority: "MUST" | "SHOULD" | "COULD";
    acceptanceCriteria: string;
  }>;
  nfr: Array<{
    description: string;
    priority: "MUST" | "SHOULD" | "COULD";
    nfrCategory: string;
    acceptanceCriteria: string;
  }>;
}

export interface TeamSrsContextSummary {
  teamName: string;
  backlogCount: number;
  planningCount: number;
  executionCount: number;
  backlogSummary: string;
  planningSummary: string;
  executionSummary: string;
  frSummary: string;
  nfrSummary: string;
}
