import { integrationsApi } from "$lib/api";
import type {
  ExternalProvider,
  GitHubRepoSummary,
  TeamIntegrationsOverview,
} from "$lib/types";

export class ProjectIntegrationsController {
  overview = $state<TeamIntegrationsOverview | null>(null);
  repos = $state<GitHubRepoSummary[]>([]);
  loading = $state(true);
  loadingRepos = $state(false);
  busy = $state(false);
  error = $state<string | null>(null);
  notice = $state<string | null>(null);
  warning = $state<string | null>(null);

  async load(teamSlug: string) {
    this.loading = true;
    this.error = null;
    try {
      this.overview = await integrationsApi.getTeamOverview(teamSlug);
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : "Gagal memuat integrasi proyek.";
    } finally {
      this.loading = false;
    }
  }

  async loadRepos(teamSlug: string) {
    this.loadingRepos = true;
    this.error = null;
    try {
      const res = await integrationsApi.listGitHubRepos(teamSlug);
      this.repos = res.repos;
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : "Gagal mengambil daftar repositori GitHub.";
    } finally {
      this.loadingRepos = false;
    }
  }

  async connectRepo(teamSlug: string, repo: GitHubRepoSummary) {
    this.busy = true;
    this.error = null;
    this.notice = null;
    this.warning = null;
    try {
      const updated = await integrationsApi.connectTeamGitHub(teamSlug, {
        repoId: repo.id,
        repoFullName: repo.fullName,
      });
      this.overview = updated;
      this.warning = updated.webhookWarning ?? null;
      this.notice = `Repositori ${repo.fullName} berhasil dihubungkan ke proyek.`;
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : "Gagal menghubungkan repositori GitHub.";
    } finally {
      this.busy = false;
    }
  }

  async connectDiscord(teamSlug: string) {
    this.busy = true;
    this.error = null;
    try {
      const { url } = await integrationsApi.getAuthorizeUrl("discord", {
        scope: "team",
        teamSlug,
      });
      window.location.href = url;
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : "Gagal memulai otorisasi Discord proyek.";
      this.busy = false;
    }
  }

  async updateDiscordFlags(
    teamSlug: string,
    payload: { notifyOnPush?: boolean; notifyOnPr?: boolean },
  ) {
    this.busy = true;
    this.error = null;
    this.notice = null;
    try {
      this.overview = await integrationsApi.updateTeamDiscord(teamSlug, payload);
      this.notice = "Preferensi notifikasi Discord diperbarui.";
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : "Gagal memperbarui preferensi Discord.";
    } finally {
      this.busy = false;
    }
  }

  async sendTestDiscord(teamSlug: string) {
    this.busy = true;
    this.error = null;
    this.notice = null;
    try {
      const res = await integrationsApi.testTeamDiscord(teamSlug);
      this.notice = `Pesan tes terkirim ke Discord (${res.taggedMembersCount} anggota terhubung ikut di-tag).`;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal mengirim pesan tes Discord.";
    } finally {
      this.busy = false;
    }
  }

  async disconnect(teamSlug: string, provider: ExternalProvider) {
    this.busy = true;
    this.error = null;
    this.notice = null;
    this.warning = null;
    try {
      this.overview = await integrationsApi.disconnectTeamProvider(
        teamSlug,
        provider,
      );
      this.notice = `Integrasi ${provider === "github" ? "GitHub" : "Discord"} proyek diputus.`;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : `Gagal memutus ${provider}.`;
    } finally {
      this.busy = false;
    }
  }
}
