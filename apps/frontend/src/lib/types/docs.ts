export type RequirementType = "FR" | "NFR";
export type RequirementPriority = "MUST" | "SHOULD" | "COULD" | "WONT";

export interface Requirement {
  id: string;
  teamId: string;
  issueId: string | null;
  type: RequirementType;
  code: string;
  description: string;
  priority: RequirementPriority;
  nfrCategory: string | null;
  acceptanceCriteria: string | null;
  createdAt: string;
  updatedAt: string;
  issue?: { number: number; title: string } | null;
  createdBy?: { name: string; initials: string } | null;
}

export interface AiGenerateRequirementsResult {
  fr: Array<{
    description: string;
    priority: string;
    acceptanceCriteria: string;
  }>;
  nfr: Array<{
    description: string;
    priority: string;
    nfrCategory: string;
    acceptanceCriteria: string;
  }>;
}

export interface SrsDocument {
  id: string;
  teamId: string;
  version: string;
  purpose: string | null;
  scope: string | null;
  glossary: Array<{ term: string; definition: string }>;
  productPerspective: string | null;
  productFunctions: string | null;
  userCharacteristics: Array<{ role: string; description: string }>;
  generalConstraints: string | null;
  uiRequirements: string | null;
  hardwareInterface: string | null;
  softwareInterface: string | null;
  commInterface: string | null;
  createdById: string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
  googleDocsUrl: string | null;
}

export type SrsSectionKey =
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

export type ExportType =
  | "planning"
  | "backlog"
  | "execution"
  | "requirements"
  | "srs";

export interface ExportDocsResponse {
  success: boolean;
  message: string;
  documentUrl: string;
  exportedAt: string;
  totalItems: number;
}

export interface GoogleDocsConfig {
  googleDocsUrl: string | null;
}

export interface CopyToGoogleDocsResult {
  googleDocsUrl: string;
  isNewUrl: boolean;
}

export interface CopyToGoogleDocsResponse {
  success: boolean;
  message: string;
  data: CopyToGoogleDocsResult;
}
