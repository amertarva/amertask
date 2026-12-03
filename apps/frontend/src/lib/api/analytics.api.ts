import { apiClient } from "./http";
import type { AnalyticsResponse } from "$lib/types";

export const analyticsApi = {
  get: (
    teamSlug: string,
    params: { from?: string; to?: string } = {},
  ): Promise<AnalyticsResponse> => {
    const qs = new URLSearchParams();
    if (params.from) qs.set("from", params.from);
    if (params.to) qs.set("to", params.to);
    const query = qs.toString() ? `?${qs}` : "";
    return apiClient(`/teams/${teamSlug}/analytics${query}`);
  },
};
