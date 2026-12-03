import { createHmac, timingSafeEqual } from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { errors } from "../../errors/app-error";

const GITHUB_API_URL = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";

export interface GitHubOAuthTokenResult {
  accessToken: string;
  scope: string;
  tokenType: string;
}

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID?.trim() &&
      process.env.GITHUB_CLIENT_SECRET?.trim(),
  );
}

export function isGitHubAppConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_APP_ID?.trim() && process.env.GITHUB_PRIVATE_KEY?.trim(),
  );
}

export function getGitHubRedirectUri(): string {
  const configured = process.env.GITHUB_REDIRECT_URI?.trim();
  if (configured) return configured;
  const port = process.env.PORT || "3000";
  return `http://localhost:${port}/integrations/github/callback`;
}

export function getGitHubOAuthAuthorizeUrl(state: string): string {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  if (!clientId) {
    throw errors.unprocessable(
      "Integrasi GitHub belum dikonfigurasi pada server (GITHUB_CLIENT_ID kosong).",
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getGitHubRedirectUri(),
    scope: "read:user user:email repo admin:repo_hook",
    state,
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeGitHubOAuthCode(
  code: string,
): Promise<GitHubOAuthTokenResult> {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw errors.unprocessable("Kredensial OAuth GitHub belum dikonfigurasi.");
  }

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: getGitHubRedirectUri(),
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw errors.internal(`GitHub OAuth gagal (${response.status}).`);
  }

  const data = (await response.json()) as {
    access_token?: string;
    scope?: string;
    token_type?: string;
    error_description?: string;
    error?: string;
  };

  if (!data.access_token) {
    throw errors.badRequest(
      data.error_description || data.error || "Kode OAuth GitHub tidak valid.",
    );
  }

  return {
    accessToken: data.access_token,
    scope: data.scope ?? "",
    tokenType: data.token_type ?? "bearer",
  };
}

export async function createGitHubAppJwt(): Promise<string> {
  const appId = process.env.GITHUB_APP_ID?.trim();
  const rawKey = process.env.GITHUB_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!appId || !rawKey) {
    throw errors.unprocessable("Konfigurasi GitHub App belum lengkap.");
  }

  const privateKey = await importPKCS8(rawKey, "RS256");
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({})
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt(now - 60)
    .setExpirationTime(now + 540)
    .setIssuer(appId)
    .sign(privateKey);
}

export async function createGitHubInstallationToken(
  installationId: number,
): Promise<string> {
  const jwt = await createGitHubAppJwt();
  const response = await fetch(
    `${GITHUB_API_URL}/app/installations/${installationId}/access_tokens`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jwt}`,
        "X-GitHub-Api-Version": GITHUB_API_VERSION,
      },
      signal: AbortSignal.timeout(8000),
    },
  );

  if (!response.ok) {
    throw errors.internal(
      `Gagal membuat installation token GitHub (${response.status}).`,
    );
  }

  const data = (await response.json()) as { token?: string };
  if (!data.token) {
    throw errors.internal("Token instalasi GitHub kosong.");
  }

  return data.token;
}

export function verifyGitHubWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !secret || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const expectedHex = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
  const expected = Buffer.from(`sha256=${expectedHex}`, "utf8");
  const received = Buffer.from(signatureHeader, "utf8");

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
}
