import { issuesApi, teamsApi } from "$lib/api";
import type {
  CreateIssuePayload,
  Issue,
  IssueListParams,
  TeamMember,
  UpdateIssuePayload,
} from "$lib/types";

export class IssuesStore {
  issues = $state<Issue[]>([]);
  members = $state<TeamMember[]>([]);
  loading = $state(true);
  error = $state<string | null>(null);

  async load(teamSlug: string, params: IssueListParams = {}): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const [issuesRes, membersRes] = await Promise.all([
        issuesApi.list(teamSlug, { limit: 100, ...params }),
        teamsApi.getMembers(teamSlug).catch(() => ({ members: [] })),
      ]);
      this.issues = issuesRes.issues;
      this.members = membersRes.members;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat daftar isu.";
    } finally {
      this.loading = false;
    }
  }

  async create(teamSlug: string, payload: CreateIssuePayload): Promise<Issue> {
    const created = await issuesApi.create(teamSlug, payload);
    this.issues = [created, ...this.issues];
    return created;
  }

  async update(id: string, payload: UpdateIssuePayload): Promise<Issue> {
    const updated = await issuesApi.update(id, payload);
    this.issues = this.issues.map((item) => (item.id === id ? updated : item));
    return updated;
  }

  async remove(id: string): Promise<void> {
    await issuesApi.remove(id);
    this.issues = this.issues.filter((item) => item.id !== id);
  }
}
