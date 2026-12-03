import { apiClient } from "./http";
import type {
  AiGenerateRequirementsResult,
  CopyToGoogleDocsResponse,
  GoogleDocsConfig,
  Requirement,
  RequirementPriority,
  RequirementType,
} from "$lib/types";

export const requirementsApi = {
  list: (
    teamSlug: string,
  ): Promise<{ fr: Requirement[]; nfr: Requirement[]; total: number }> =>
    apiClient(`/teams/${teamSlug}/requirements`),

  create: (
    teamSlug: string,
    payload: {
      type: RequirementType;
      description: string;
      issueId?: string;
      priority?: RequirementPriority;
      nfrCategory?: string;
      acceptanceCriteria?: string;
    },
  ): Promise<Requirement> =>
    apiClient(`/teams/${teamSlug}/requirements`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (
    teamSlug: string,
    id: string,
    payload: Partial<{
      description: string;
      priority: RequirementPriority;
      nfrCategory: string;
      acceptanceCriteria: string;
    }>,
  ): Promise<Requirement> =>
    apiClient(`/teams/${teamSlug}/requirements/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  delete: (teamSlug: string, id: string): Promise<{ message: string }> =>
    apiClient(`/teams/${teamSlug}/requirements/${id}`, {
      method: "DELETE",
    }),

  aiGenerate: (
    teamSlug: string,
    payload: {
      issueTitle: string;
      issueDescription?: string;
      role?: string;
    },
  ): Promise<AiGenerateRequirementsResult> =>
    apiClient(`/teams/${teamSlug}/requirements/ai-generate`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  async getGoogleDocsUrl(teamSlug: string): Promise<GoogleDocsConfig> {
    const response = await apiClient<{
      success: boolean;
      data: GoogleDocsConfig;
    }>(`/teams/${teamSlug}/requirements/google-docs`);
    return response.data;
  },

  copyToGoogleDocs: (
    teamSlug: string,
    googleDocsUrl?: string,
  ): Promise<CopyToGoogleDocsResponse> =>
    apiClient(`/teams/${teamSlug}/requirements/google-docs/copy`, {
      method: "POST",
      body: JSON.stringify({ googleDocsUrl }),
    }),
};
