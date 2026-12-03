import { tokenStorage } from "./token";

function getBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_URL ?? "").trim();
  if (!configured) {
    // Default to Vite dev proxy (/api -> backend root without /api prefix)
    return "/api";
  }
  return configured.replace(/\/+$/, "");
}

const BASE_URL = getBaseUrl();

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return false;

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        tokenStorage.clearTokens();
        return false;
      }

      const data = await res.json();
      tokenStorage.setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      tokenStorage.clearTokens();
      return false;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiClient<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${BASE_URL}${normalizedPath}`;
  const accessToken = tokenStorage.getAccessToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError(
      0,
      "Tidak dapat terhubung ke server. Pastikan koneksi internet dan server backend aktif.",
    );
  }

  if (res.status === 401 && !normalizedPath.startsWith("/auth/")) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      const newToken = tokenStorage.getAccessToken();
      if (newToken) {
        headers["Authorization"] = `Bearer ${newToken}`;
      }
      res = await fetch(url, { ...options, headers });
    } else {
      throw new ApiError(401, "Sesi telah berakhir. Silakan masuk kembali.");
    }
  }

  if (!res.ok) {
    let errorMessage = `Terjadi kesalahan (${res.status})`;
    let errorCode: string | undefined;
    try {
      const body = await res.json();
      errorMessage = body.message || body.error || errorMessage;
      errorCode = body.code;
    } catch {
      // Non-JSON error body
    }
    throw new ApiError(res.status, errorMessage, errorCode);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
