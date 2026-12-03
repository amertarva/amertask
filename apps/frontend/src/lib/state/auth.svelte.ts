import {
  AUTH_TOKEN_CHANGED_EVENT,
  authApi,
  tokenStorage,
  usersApi,
} from "$lib/api";
import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  UserWithTeams,
} from "$lib/types";

class AuthState {
  user = $state<UserWithTeams | null>(null);
  isLoading = $state(true);
  isInitialized = $state(false);
  error = $state<string | null>(null);
  private initPromise: Promise<void> | null = null;
  private listenerAttached = false;

  get isAuthenticated(): boolean {
    return this.user !== null;
  }

  init(): Promise<void> {
    if (this.initPromise) return this.initPromise;

    if (!this.listenerAttached && typeof window !== "undefined") {
      this.listenerAttached = true;
      window.addEventListener(AUTH_TOKEN_CHANGED_EVENT, () => {
        if (!tokenStorage.hasToken()) {
          this.user = null;
        }
      });
    }

    this.initPromise = this.loadCurrentUser().finally(() => {
      this.isInitialized = true;
      this.isLoading = false;
      this.initPromise = null;
    });
    return this.initPromise;
  }

  private async loadCurrentUser(): Promise<void> {
    if (!tokenStorage.hasToken()) {
      this.user = null;
      return;
    }

    this.isLoading = true;
    this.error = null;
    try {
      this.user = await usersApi.getMe();
    } catch (err) {
      this.user = null;
      tokenStorage.clearTokens();
      this.error = err instanceof Error ? err.message : "Gagal memuat sesi.";
    }
  }

  async refreshUser(): Promise<UserWithTeams | null> {
    if (!tokenStorage.hasToken()) {
      this.user = null;
      return null;
    }
    try {
      const me = await usersApi.getMe();
      this.user = me;
      return me;
    } catch {
      return this.user;
    }
  }

  async login(payload: LoginPayload): Promise<UserWithTeams> {
    this.error = null;
    await authApi.login(payload);
    const me = await usersApi.getMe();
    this.user = me;
    this.isInitialized = true;
    this.isLoading = false;
    return me;
  }

  async register(payload: RegisterPayload): Promise<UserWithTeams> {
    this.error = null;
    await authApi.register(payload);
    const me = await usersApi.getMe();
    this.user = me;
    this.isInitialized = true;
    this.isLoading = false;
    return me;
  }

  async updateProfile(payload: UpdateProfilePayload): Promise<UserWithTeams> {
    const updated = await usersApi.updateMe(payload);
    this.user = updated;
    return updated;
  }

  async logout(): Promise<void> {
    await authApi.logout();
    this.user = null;
    this.error = null;
  }
}

export const authState = new AuthState();
