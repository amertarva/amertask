import { AUTH_TOKEN_CHANGED_EVENT, teamsApi, tokenStorage } from "$lib/api";
import type { TeamWithRole } from "$lib/types";

const CACHE_TTL_MS = 60_000;
const RETRY_DELAYS_MS = [150, 400];

class TeamsState {
  teams = $state<TeamWithRole[]>([]);
  isLoading = $state(false);
  hasLoaded = $state(false);
  error = $state<string | null>(null);
  private lastFetchedAt = 0;
  private inflight: Promise<TeamWithRole[]> | null = null;
  private listenerAttached = false;

  constructor() {
    this.attachTokenListener();
  }

  private attachTokenListener(): void {
    if (this.listenerAttached || typeof window === "undefined") return;
    this.listenerAttached = true;
    window.addEventListener(AUTH_TOKEN_CHANGED_EVENT, () => {
      if (!tokenStorage.hasToken()) {
        this.reset();
      } else {
        this.invalidate();
      }
    });
  }

  getTeamBySlug(slug: string): TeamWithRole | undefined {
    return this.teams.find(
      (team) => team.slug.toLowerCase() === slug.toLowerCase(),
    );
  }

  isCacheFresh(): boolean {
    return this.hasLoaded && Date.now() - this.lastFetchedAt < CACHE_TTL_MS;
  }

  async fetchTeams(force = false): Promise<TeamWithRole[]> {
    if (!tokenStorage.hasToken()) {
      this.reset();
      return [];
    }

    if (!force && this.isCacheFresh()) {
      return this.teams;
    }

    if (this.inflight) {
      return this.inflight;
    }

    this.isLoading = true;
    this.error = null;

    this.inflight = this.fetchWithRetry()
      .then((list) => {
        this.teams = list;
        this.hasLoaded = true;
        this.lastFetchedAt = Date.now();
        this.error = null;
        return list;
      })
      .catch((err) => {
        this.error =
          err instanceof Error ? err.message : "Gagal memuat daftar proyek.";
        throw err;
      })
      .finally(() => {
        this.isLoading = false;
        this.inflight = null;
      });

    return this.inflight;
  }

  // Handles transient post-login race before backend membership visibility settles
  private async fetchWithRetry(): Promise<TeamWithRole[]> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        return await teamsApi.list();
      } catch (err) {
        lastError = err;
        const delay = RETRY_DELAYS_MS[attempt];
        if (delay === undefined || !tokenStorage.hasToken()) break;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    throw lastError;
  }

  invalidate(): void {
    this.lastFetchedAt = 0;
  }

  reset(): void {
    this.teams = [];
    this.isLoading = false;
    this.hasLoaded = false;
    this.error = null;
    this.lastFetchedAt = 0;
    this.inflight = null;
  }
}

export const teamsState = new TeamsState();
