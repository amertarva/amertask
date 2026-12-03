import { issuesApi, requirementsApi } from "$lib/api";
import type {
  Issue,
  Requirement,
  RequirementPriority,
  RequirementType,
} from "$lib/types";

export interface RequirementDraftItem {
  key: string;
  selected: boolean;
  type: RequirementType;
  description: string;
  priority: RequirementPriority;
  nfrCategory?: string;
  acceptanceCriteria: string;
}

export function normalizeReqPriority(val: string): RequirementPriority {
  const up = val.toUpperCase();
  if (up === "MUST" || up === "SHOULD" || up === "COULD" || up === "WONT") {
    return up;
  }
  return "SHOULD";
}

export class RequirementsController {
  frList = $state<Requirement[]>([]);
  nfrList = $state<Requirement[]>([]);
  issues = $state<Issue[]>([]);
  savedDocsUrl = $state<string | null>(null);
  loading = $state(true);
  error = $state<string | null>(null);

  get mustCount(): number {
    return [...this.frList, ...this.nfrList].filter((item) => item.priority === "MUST")
      .length;
  }

  get isEmpty(): boolean {
    return this.frList.length === 0 && this.nfrList.length === 0;
  }

  async load(teamSlug: string): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const [reqRes, issuesRes, docsRes] = await Promise.all([
        requirementsApi.list(teamSlug),
        issuesApi.list(teamSlug, { limit: 100 }).catch(() => ({
          issues: [],
          pagination: { page: 1, limit: 100, total: 0, totalPages: 1 },
        })),
        requirementsApi
          .getGoogleDocsUrl(teamSlug)
          .catch(() => ({ googleDocsUrl: null })),
      ]);
      this.frList = reqRes.fr;
      this.nfrList = reqRes.nfr;
      this.issues = issuesRes.issues;
      this.savedDocsUrl = docsRes.googleDocsUrl;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat daftar requirements.";
    } finally {
      this.loading = false;
    }
  }

  async saveManual(
    teamSlug: string,
    payload: {
      type: RequirementType;
      description: string;
      priority: RequirementPriority;
      nfrCategory?: string;
      acceptanceCriteria?: string;
    },
    editingId?: string,
  ): Promise<void> {
    if (editingId) {
      await requirementsApi.update(teamSlug, editingId, {
        description: payload.description,
        priority: payload.priority,
        nfrCategory: payload.nfrCategory,
        acceptanceCriteria: payload.acceptanceCriteria,
      });
    } else {
      await requirementsApi.create(teamSlug, payload);
    }
    await this.load(teamSlug);
  }

  async remove(teamSlug: string, id: string): Promise<void> {
    await requirementsApi.delete(teamSlug, id);
    await this.load(teamSlug);
  }
}
