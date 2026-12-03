import { teamsApi } from "$lib/api";
import { router } from "$lib/router/router.svelte";
import { teamsState } from "$lib/state/teams.svelte";
import type { TeamType } from "$lib/types";

export function generateProjectSlug(input: string): string {
  const words = input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 5);
  return words
    .map((w) => w[0])
    .join("")
    .slice(0, 5);
}

export class NewProjectWizard {
  step = $state<1 | 2 | 3>(1);
  projectType = $state<TeamType>("it");
  name = $state("");
  slug = $state("");
  private slugEditedManually = false;
  description = $state("");
  company = $state("");
  workArea = $state("");
  startDate = $state("");
  endDate = $state("");
  githubRepo = $state("");
  googleDocsUrl = $state("");
  submitting = $state(false);
  errorMessage = $state<string | null>(null);

  get progressValue(): number {
    return (this.step / 3) * 100;
  }

  setName(val: string): void {
    this.name = val;
    if (!this.slugEditedManually) {
      this.slug = generateProjectSlug(val);
    }
  }

  setSlug(val: string): void {
    this.slugEditedManually = true;
    this.slug = val
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "")
      .slice(0, 12);
  }

  nextStep(): void {
    this.errorMessage = null;
    if (this.step === 1) {
      if (!this.name.trim()) {
        this.errorMessage = "Nama proyek wajib diisi.";
        return;
      }
      if (!this.slug.trim() || this.slug.trim().length < 2) {
        this.errorMessage = "Kode slug minimal 2 karakter (contoh: ENG).";
        return;
      }
      this.step = 2;
      return;
    }
    if (this.step === 2) {
      if (this.startDate && this.endDate && this.endDate < this.startDate) {
        this.errorMessage = "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
        return;
      }
      this.step = 3;
    }
  }

  prevStep(): void {
    this.errorMessage = null;
    if (this.step === 3) this.step = 2;
    else if (this.step === 2) this.step = 1;
    else router.navigate("/home");
  }

  async submit(): Promise<void> {
    this.errorMessage = null;
    this.submitting = true;
    try {
      const created = await teamsApi.create({
        name: this.name.trim(),
        slug: this.slug.trim().toUpperCase(),
        type: this.projectType,
      });

      const hasExtra =
        this.description.trim() ||
        this.company.trim() ||
        this.workArea.trim() ||
        this.startDate ||
        this.endDate ||
        this.githubRepo.trim() ||
        this.googleDocsUrl.trim();

      if (hasExtra) {
        await teamsApi.updateSettings(created.slug, {
          description: this.description.trim() || undefined,
          company: this.company.trim() || undefined,
          workArea: this.workArea.trim() || undefined,
          startDate: this.startDate || undefined,
          endDate: this.endDate || undefined,
          integrations:
            this.githubRepo.trim() || this.googleDocsUrl.trim()
              ? {
                  githubRepo: this.githubRepo.trim() || undefined,
                  googleDocsUrl: this.googleDocsUrl.trim() || undefined,
                }
              : undefined,
        });
      }

      teamsState.invalidate();
      await teamsState.fetchTeams(true);
      router.replace(`/projects/${created.slug}`);
    } catch (err) {
      this.errorMessage =
        err instanceof Error ? err.message : "Gagal membuat proyek baru.";
    } finally {
      this.submitting = false;
    }
  }
}
