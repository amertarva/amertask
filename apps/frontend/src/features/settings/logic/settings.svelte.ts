import { teamsApi } from "$lib/api";
import { teamsState } from "$lib/state/teams.svelte";
import type { ProjectSettings, TeamType } from "$lib/types";

export class ProjectSettingsController {
  settings = $state<ProjectSettings | null>(null);
  loading = $state(true);
  error = $state<string | null>(null);

  name = $state("");
  type = $state<TeamType>("it");
  description = $state("");
  company = $state("");
  workArea = $state("");
  startDate = $state("");
  endDate = $state("");
  githubRepo = $state("");
  googleDocsUrl = $state("");
  separateDocsEnabled = $state(false);
  backlogDocs = $state("");
  planningDocs = $state("");
  executionDocs = $state("");
  rDocs = $state("");
  srsDocs = $state("");

  isDirty = $state(false);
  saving = $state(false);
  saveSuccess = $state<string | null>(null);
  saveError = $state<string | null>(null);

  async load(teamSlug: string): Promise<void> {
    this.loading = true;
    this.error = null;
    this.saveSuccess = null;
    this.saveError = null;
    try {
      const data = await teamsApi.getSettings(teamSlug);
      this.settings = data;
      this.hydrate(data);
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat pengaturan proyek.";
    } finally {
      this.loading = false;
    }
  }

  private hydrate(data: ProjectSettings): void {
    this.name = data.name ?? "";
    this.type = data.type ?? "it";
    this.description = data.description ?? "";
    this.company = data.company ?? "";
    this.workArea = data.workArea ?? "";
    this.startDate = data.startDate ? data.startDate.slice(0, 10) : "";
    this.endDate = data.endDate ? data.endDate.slice(0, 10) : "";
    this.githubRepo = data.integrations?.githubRepo ?? "";
    this.googleDocsUrl = data.integrations?.googleDocsUrl ?? "";
    this.separateDocsEnabled = Boolean(data.integrations?.separateDocsEnabled);
    this.backlogDocs = data.integrations?.backlogDocs ?? "";
    this.planningDocs = data.integrations?.planningDocs ?? "";
    this.executionDocs = data.integrations?.executionDocs ?? "";
    this.rDocs = data.integrations?.rDocs ?? "";
    this.srsDocs = data.integrations?.srsDocs ?? "";
    this.isDirty = false;
  }

  markDirty(): void {
    this.isDirty = true;
    this.saveSuccess = null;
    this.saveError = null;
  }

  async save(teamSlug: string): Promise<void> {
    this.saveError = null;
    this.saveSuccess = null;

    if (!this.name.trim()) {
      this.saveError = "Nama proyek wajib diisi.";
      return;
    }
    if (this.startDate && this.endDate && this.endDate < this.startDate) {
      this.saveError = "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
      return;
    }

    this.saving = true;
    try {
      const updated = await teamsApi.updateSettings(teamSlug, {
        name: this.name.trim(),
        type: this.type,
        description: this.description.trim() || undefined,
        company: this.company.trim() || undefined,
        workArea: this.workArea.trim() || undefined,
        startDate: this.startDate || undefined,
        endDate: this.endDate || undefined,
        integrations: {
          githubRepo: this.githubRepo.trim() || undefined,
          googleDocsUrl: this.googleDocsUrl.trim() || undefined,
          separateDocsEnabled: this.separateDocsEnabled,
          backlogDocs: this.backlogDocs.trim() || undefined,
          planningDocs: this.planningDocs.trim() || undefined,
          executionDocs: this.executionDocs.trim() || undefined,
          rDocs: this.rDocs.trim() || undefined,
          srsDocs: this.srsDocs.trim() || undefined,
        },
      });
      this.settings = updated;
      this.hydrate(updated);
      teamsState.invalidate();
      await teamsState.fetchTeams(true);
      this.saveSuccess = "Pengaturan proyek berhasil disimpan.";
    } catch (err) {
      this.saveError =
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan proyek.";
    } finally {
      this.saving = false;
    }
  }
}
