import { errors } from "../../errors/app-error";

const GITHUB_API_URL = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";

export interface GitHubUserProfile {
  id: string;
  login: string;
  avatarUrl: string | null;
  email: string | null;
}

export interface GitHubRepoSummary {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  isPrivate: boolean;
  defaultBranch: string;
  htmlUrl: string;
  canAdmin: boolean;
}

export interface GitHubCommitSummary {
  sha: string;
  message: string;
  url: string;
  occurredAt: string;
  authorLogin: string | null;
  authorName: string | null;
  authorEmail: string | null;
  authorAvatarUrl: string | null;
}

async function githubFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${GITHUB_API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": "Amertask-Integration",
      "X-GitHub-Api-Version": GITHUB_API_VERSION,
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(9000),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    const detail = body.message || `HTTP ${response.status}`;
    if (response.status === 401) {
      throw errors.unauthorized(
        `Sesi GitHub kedaluwarsa (${detail}). Hubungkan ulang akun GitHub Anda.`,
      );
    }
    throw errors.badRequest(`GitHub API error: ${detail}`);
  }

  return (await response.json()) as T;
}

export async function fetchGitHubUser(
  accessToken: string,
): Promise<GitHubUserProfile> {
  const data = await githubFetch<{
    id: number;
    login: string;
    avatar_url?: string | null;
    email?: string | null;
  }>("/user", accessToken);

  return {
    id: String(data.id),
    login: data.login,
    avatarUrl: data.avatar_url ?? null,
    email: data.email ?? null,
  };
}

export async function fetchGitHubUserRepos(
  accessToken: string,
): Promise<GitHubRepoSummary[]> {
  const data = await githubFetch<
    Array<{
      id: number;
      name: string;
      full_name: string;
      owner: { login: string };
      private: boolean;
      default_branch: string;
      html_url: string;
      permissions?: { admin?: boolean };
    }>
  >("/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator,organization_member", accessToken);

  return data.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    owner: repo.owner.login,
    isPrivate: repo.private,
    defaultBranch: repo.default_branch,
    htmlUrl: repo.html_url,
    canAdmin: Boolean(repo.permissions?.admin),
  }));
}

export async function ensureGitHubRepoWebhook(params: {
  accessToken: string;
  owner: string;
  repo: string;
  webhookUrl: string;
  secret: string;
}): Promise<{ id: number; created: boolean }> {
  const { accessToken, owner, repo, webhookUrl, secret } = params;

  const hooks = await githubFetch<
    Array<{ id: number; config?: { url?: string } }>
  >(`/repos/${owner}/${repo}/hooks?per_page=50`, accessToken);

  const existing = hooks.find((hook) => hook.config?.url === webhookUrl);
  if (existing) {
    await githubFetch(`/repos/${owner}/${repo}/hooks/${existing.id}`, accessToken, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        active: true,
        events: ["push", "create", "delete", "pull_request"],
        config: {
          url: webhookUrl,
          content_type: "json",
          secret,
          insecure_ssl: "0",
        },
      }),
    });
    return { id: existing.id, created: false };
  }

  const created = await githubFetch<{ id: number }>(
    `/repos/${owner}/${repo}/hooks`,
    accessToken,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "web",
        active: true,
        events: ["push", "create", "delete", "pull_request"],
        config: {
          url: webhookUrl,
          content_type: "json",
          secret,
          insecure_ssl: "0",
        },
      }),
    },
  );

  return { id: created.id, created: true };
}

export async function deleteGitHubRepoWebhook(
  accessToken: string,
  owner: string,
  repo: string,
  webhookId: number,
): Promise<void> {
  await githubFetch(
    `/repos/${owner}/${repo}/hooks/${webhookId}`,
    accessToken,
    { method: "DELETE" },
  ).catch(() => undefined);
}

export async function fetchGitHubRepoCommits(params: {
  accessToken: string;
  owner: string;
  repo: string;
  perPage?: number;
  author?: string;
}): Promise<GitHubCommitSummary[]> {
  const query = new URLSearchParams({
    per_page: String(Math.min(100, Math.max(1, params.perPage ?? 30))),
  });
  if (params.author) {
    query.set("author", params.author);
  }

  const data = await githubFetch<
    Array<{
      sha: string;
      html_url: string;
      commit: {
        message: string;
        author?: { name?: string; email?: string; date?: string } | null;
      };
      author?: { login?: string; avatar_url?: string } | null;
    }>
  >(`/repos/${params.owner}/${params.repo}/commits?${query.toString()}`, params.accessToken);

  return data.map((item) => ({
    sha: item.sha,
    message: item.commit.message,
    url: item.html_url,
    occurredAt: item.commit.author?.date ?? new Date().toISOString(),
    authorLogin: item.author?.login ?? null,
    authorName: item.commit.author?.name ?? null,
    authorEmail: item.commit.author?.email ?? null,
    authorAvatarUrl: item.author?.avatar_url ?? null,
  }));
}
