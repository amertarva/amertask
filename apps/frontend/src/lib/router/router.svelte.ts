export interface MatchedRoute {
  pattern: string;
  params: Record<string, string>;
}

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  const withoutTrailing = path.replace(/\/+$/, "");
  return withoutTrailing.startsWith("/")
    ? withoutTrailing
    : `/${withoutTrailing}`;
}

export function matchPattern(
  pattern: string,
  pathname: string,
): Record<string, string> | null {
  const normPattern = normalizePath(pattern);
  const normPath = normalizePath(pathname);

  if (normPattern === normPath) return {};

  const patternParts = normPattern.split("/").filter(Boolean);
  const pathParts = normPath.split("/").filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i];
    const actual = pathParts[i];
    if (p.startsWith(":")) {
      params[p.slice(1)] = decodeURIComponent(actual);
    } else if (p !== actual) {
      return null;
    }
  }
  return params;
}

class RouterState {
  pathname = $state(
    typeof window !== "undefined" ? normalizePath(window.location.pathname) : "/",
  );
  search = $state(typeof window !== "undefined" ? window.location.search : "");
  private initialized = false;

  get searchParams(): URLSearchParams {
    return new URLSearchParams(this.search);
  }

  get fullPath(): string {
    return `${this.pathname}${this.search}`;
  }

  init(): void {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    this.syncFromLocation();
    window.addEventListener("popstate", () => {
      this.syncFromLocation();
    });
  }

  private syncFromLocation(): void {
    this.pathname = normalizePath(window.location.pathname);
    this.search = window.location.search;
  }

  navigate(to: string, options: { replace?: boolean } = {}): void {
    if (typeof window === "undefined") return;
    const url = new URL(to, window.location.origin);
    const nextPath = normalizePath(url.pathname);
    const nextSearch = url.search;
    const nextFull = `${nextPath}${nextSearch}${url.hash}`;

    if (options.replace) {
      window.history.replaceState({}, "", nextFull);
    } else {
      window.history.pushState({}, "", nextFull);
    }

    this.pathname = nextPath;
    this.search = nextSearch;
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }

  replace(to: string): void {
    this.navigate(to, { replace: true });
  }

  back(): void {
    if (typeof window !== "undefined") {
      window.history.back();
    }
  }

  match(patterns: readonly string[]): MatchedRoute | null {
    for (const pattern of patterns) {
      const params = matchPattern(pattern, this.pathname);
      if (params !== null) {
        return { pattern, params };
      }
    }
    return null;
  }

  isActive(href: string, exact = false): boolean {
    const target = normalizePath(href.split("?")[0]);
    if (exact) return this.pathname === target;
    return (
      this.pathname === target || this.pathname.startsWith(`${target}/`)
    );
  }
}

export const router = new RouterState();
