import { apiClient } from "./http";
import type { ExportDocsResponse, ExportType } from "$lib/types";

export const exportApi = {
  copyToDocs: (
    teamSlug: string,
    type: ExportType,
  ): Promise<ExportDocsResponse> =>
    apiClient<ExportDocsResponse>(`/teams/${teamSlug}/export/docs`, {
      method: "POST",
      body: JSON.stringify({ type }),
    }),
};
