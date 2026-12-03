import { teamsApi, triageApi } from "$lib/api";
import type { Issue, IssuePriority, TeamMember } from "$lib/types";

export class TriageController {
  issues = $state<Issue[]>([]);
  members = $state<TeamMember[]>([]);
  loading = $state(true);
  error = $state<string | null>(null);

  async load(teamSlug: string): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const [triageRes, membersRes] = await Promise.all([
        triageApi.list(teamSlug),
        teamsApi.getMembers(teamSlug).catch(() => ({ members: [] })),
      ]);
      this.issues = triageRes.issues;
      this.members = membersRes.members;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat antrean triage.";
    } finally {
      this.loading = false;
    }
  }

  async accept(
    issueId: string,
    payload: { priority: IssuePriority; assigneeId?: string },
  ): Promise<void> {
    await triageApi.accept(issueId, payload);
    this.issues = this.issues.filter((item) => item.id !== issueId);
  }

  async decline(issueId: string, reason?: string): Promise<void> {
    await triageApi.decline(issueId, { reason });
    this.issues = this.issues.filter((item) => item.id !== issueId);
  }
}
