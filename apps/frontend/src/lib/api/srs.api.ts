import { apiClient } from "./http";
import type {
  CopyToGoogleDocsResponse,
  GoogleDocsConfig,
  Requirement,
  SrsDocument,
  SrsSectionKey,
} from "$lib/types";

export const srsApi = {
  get: (
    teamSlug: string,
  ): Promise<{
    srs: SrsDocument | null;
    fr: Requirement[];
    nfr: Requirement[];
  }> => apiClient(`/teams/${teamSlug}/srs`),

  upsert: (
    teamSlug: string,
    payload: Partial<SrsDocument>,
  ): Promise<SrsDocument> =>
    apiClient(`/teams/${teamSlug}/srs`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  aiGenerateSection: (
    teamSlug: string,
    section: SrsSectionKey,
  ): Promise<{ section: SrsSectionKey; content: string }> =>
    apiClient(`/teams/${teamSlug}/srs/ai-generate-section`, {
      method: "POST",
      body: JSON.stringify({ section }),
    }),

  async getGoogleDocsUrl(teamSlug: string): Promise<GoogleDocsConfig> {
    const response = await apiClient<{
      success: boolean;
      data: GoogleDocsConfig;
    }>(`/teams/${teamSlug}/srs/google-docs`);
    return response.data;
  },

  copyToGoogleDocs: (
    teamSlug: string,
    googleDocsUrl?: string,
  ): Promise<CopyToGoogleDocsResponse> =>
    apiClient(`/teams/${teamSlug}/srs/google-docs/copy`, {
      method: "POST",
      body: JSON.stringify({ googleDocsUrl }),
    }),
};
