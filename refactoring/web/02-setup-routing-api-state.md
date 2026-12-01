# 02. Setup Vite 8, Routing SPA, API Client, dan Svelte 5 Runes State

Dokumen ini merinci fondasi `apps/frontend`: konfigurasi build & Tailwind v4, router SPA berbasis History API, pembersihan lapisan `lib/api/`, dan migrasi React Context, Zustand, serta custom hooks ke Svelte 5 runes (`.svelte.ts`) sesuai dokumentasi Context7 Svelte 5.

---

## 1. Paket & Konfigurasi Dasar `apps/frontend`

### Dependency yang Dipasang di `apps/frontend`
```bash
bun add @lucide/svelte @xyflow/svelte chart.js clsx tailwind-merge date-fns html-to-image sweetalert2
bun add -d tailwindcss @tailwindcss/vite
```

Catatan sesuai `docs/ponytail.md`:
- Tidak memasang `zustand`, `framer-motion`, `motion`, `react-chartjs-2`, `frappe-gantt`, maupun `@dnd-kit/*`.
- Jika `sweetalert2` (hanya dipakai di 3 tempat pada `apps/web`) ingin diganti dengan komponen `Modal.svelte` internal pada fase akhir, dependency ini bisa dihapus nanti.

### `vite.config.ts` (Alias `@` + Tailwind v4 + Dev Proxy `/api`)
Menggantikan seluruh 41 file Next.js API proxy di lokal:

```ts
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backendTarget = env.VITE_BACKEND_TARGET || "http://localhost:3000";

  return {
    plugins: [tailwindcss(), svelte()],
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
    server: {
      port: 3001,
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  };
});
```

### `tsconfig.app.json`
Tambahkan `"paths": { "@/*": ["./src/*"] }` agar `svelte-check` dan editor menyelesaikan import `@/...` dengan ketat.

### `vercel.json` (Produksi SPA Fallback)
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Pada produksi, set `VITE_API_URL=https://api-amertask.vercel.app` (langsung ke `apps/server` karena CORS di `apps/server` sudah mendukung `FRONTEND_URL`), atau tambahkan rule rewrite `/api/(.*)` menuju backend sebelum fallback `/(.*)`.

### `src/app.css` & `index.html`
- Pindahkan tag `<link>` Google Fonts `Plus Jakarta Sans` ke `index.html` (lebih cepat daripada `@import url(...)` di dalam CSS).
- Pindahkan seluruh CSS variables tema Amerta (`:root`, `[data-theme="school"]`, `[data-theme="work"]`, scrollbar, utility styles) dari `apps/web/src/app/globals.css` ke `apps/frontend/src/app.css` dengan `@import "tailwindcss";`.

---

## 2. Router SPA Ringan (`src/lib/router/`)

Karena `apps/frontend` adalah Vite + Svelte 5 SPA dengan 21 route yang polanya jelas dan datar, cukup bangun router History API berbasis Svelte 5 runes (<90 baris) tanpa library berat yang belum matang di Svelte 5 / Vite 8:

### Kontrak `src/lib/router/router.svelte.ts`
- Reactive state menggunakan Svelte 5 `$state`:
  - `pathname`: `window.location.pathname`
  - `search`: `window.location.search`
  - `searchParams` (`$derived`): `new URLSearchParams(search)` (penting untuk `/join/:teamSlug?token=...`)
- Fungsi navigasi:
  - `navigate(to: string, options?: { replace?: boolean })`: memanggil `history.pushState` / `replaceState`, memperbarui state `pathname` & `search`, dan `window.scrollTo(0, 0)`.
  - Listener global `popstate` agar tombol Back/Forward browser selalu sinkron.
- Fungsi `matchRoute(pattern: string, path: string): Record<string, string> | null`:
  - Mendukung segmen dinamis seperti `/projects/:teamSlug/team/:userId` dan `/join/:teamSlug`.
  - Pastikan route statis (`/projects/inbox`) dicocokkan **sebelum** `/projects/:teamSlug`.

### `src/lib/router/Link.svelte`
Pengganti `next/link` (9 file di `apps/web`):
- Menerima `href`, `class`, `children` (`Snippet`), dan atribut `<a>` standar.
- Mengintersep klik kiri biasa (tanpa Ctrl/Meta/Shift dan tanpa `target="_blank"`) untuk memanggil `navigate(href)`.
- Tetap merender tag `<a href={href}>` asli sehingga aksesibilitas keyboard (`Tab`, `Enter`) dan klik kanan "Open in new tab" tetap berfungsi (aturan R-32 `ANTISLOP-ID.md`).

### Pemetaan Migrasi `next/navigation` (22 import di `apps/web`)
| API `next/navigation` | Pengganti di `apps/frontend` |
| --- | --- |
| `useRouter().push(url)` | `navigate(url)` |
| `useRouter().replace(url)` | `navigate(url, { replace: true })` |
| `usePathname()` | `router.pathname` |
| `useSearchParams()` | `router.searchParams` |
| `useParams()` | Props `params` yang dikirim oleh matcher di `App.svelte` |

---

## 3. Perapihan API Client (`src/lib/api/`)

Seluruh file di `apps/web/src/lib/core/` sudah berbentuk pure TypeScript (tidak bergantung pada React), sehingga dapat dipindahkan langsung ke `src/lib/api/` dengan perbaikan berikut:

### Perbaikan Wajib di `src/lib/api/http.ts`
1. **Hapus kebocoran token**: Hapus blok `console.log("🌐 API Request:", { ..., tokenPreview: ... })` (baris 112 sampai 117 di `apps/web/src/lib/core/http.ts`) dan `console.log("🔧 BASE_URL configured:", BASE_URL)`.
2. **Ganti env Next.js ke Vite**: Ubah `process.env.NEXT_PUBLIC_API_URL` menjadi `import.meta.env.VITE_API_URL ?? ""`.
3. **Sederhanakan normalisasi `BASE_URL`**:
   - Jika `VITE_API_URL` kosong (mode dev dengan Vite proxy), pakai `"/api"`.
   - Jika diisi URL absolut backend (`https://api-amertask.vercel.app`), pakai langsung tanpa memaksa menambah suffix `/api` (karena `apps/server` tidak memakai prefix `/api`).
4. **Pertahankan single-flight token refresh**: Pertahankan mekanisme `isRefreshing` + `refreshPromise` untuk mencegah beberapa request 401 memicu `/auth/refresh` serentak.

### Konsolidasi File API (16 file lama -> 13 file)
- Gabungkan `planning.api.ts` (43 baris) + `standalone-planning.api.ts` (163 baris) menjadi `src/lib/api/planning.api.ts`.
- Pecah `google-docs-requirements.api.ts` (90 baris):
  - Fungsi `requirements` Google Docs -> gabung ke `src/lib/api/requirements.api.ts`.
  - Fungsi `srs` Google Docs -> gabung ke `src/lib/api/srs.api.ts`.
- Simpan `token.ts` di `src/lib/api/token.ts` (tetap pertahankan key `amertask_access_token` & `amertask_refresh_token` agar sesi user yang ada tidak hilang).

---

## 4. Migrasi State Management ke Svelte 5 Runes (`.svelte.ts`)

Sesuai dokumentasi Context7 Svelte 5, file `.svelte.ts` memungkinkan penggunaan `$state` dan `$derived` di level modul atau class tanpa Context Provider berlapis dan tanpa Zustand.

### 4.1. `src/lib/state/auth.svelte.ts` (Pengganti `AuthContext.tsx` 175 baris + `useAuth.ts`)
```ts
import { authApi, usersApi, tokenStorage, ApiError } from "@/lib/api";
import { AUTH_TOKEN_CHANGED_EVENT } from "@/lib/api/token";
import type { User, LoginPayload, RegisterPayload } from "@/lib/types/auth";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

class AuthState {
  user = $state<User | null>(null);
  status = $state<AuthStatus>("loading");
  error = $state<string | null>(null);

  isAuthenticated = $derived(this.status === "authenticated");
  isLoading = $derived(this.status === "loading");

  async syncFromStorage() {
    if (!tokenStorage.hasTokens()) {
      this.user = null;
      this.status = "unauthenticated";
      return;
    }

    try {
      this.user = await usersApi.getMe();
      this.status = "authenticated";
    } catch {
      tokenStorage.clearTokens();
      this.user = null;
      this.status = "unauthenticated";
    }
  }

  init() {
    void this.syncFromStorage();
    const onTokenChange = () => {
      this.status = "loading";
      void this.syncFromStorage();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "amertask_access_token" || e.key === "amertask_refresh_token") {
        onTokenChange();
      }
    };

    window.addEventListener(AUTH_TOKEN_CHANGED_EVENT, onTokenChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(AUTH_TOKEN_CHANGED_EVENT, onTokenChange);
      window.removeEventListener("storage", onStorage);
    };
  }

  async login(payload: LoginPayload) {
    this.error = null;
    this.status = "loading";
    try {
      const { user } = await authApi.login(payload);
      this.user = user;
      this.status = "authenticated";
    } catch (err) {
      this.error = err instanceof ApiError ? err.message : "Login gagal. Coba lagi.";
      this.user = null;
      this.status = "unauthenticated";
      throw err;
    }
  }

  async register(payload: RegisterPayload) { /* pola sama dengan login */ }

  async logout() {
    await authApi.logout();
    this.user = null;
    this.status = "unauthenticated";
    this.error = null;
  }

  clearError() {
    this.error = null;
  }
}

export const authState = new AuthState();
```

### 4.2. `src/lib/state/theme.svelte.ts` (Pengganti `useThemeStore.ts` + `lib/theme.ts` + `ThemeProvider.tsx`)
- Tidak perlu Zustand `persist` hanya untuk 2 string di `localStorage`.
- Simpan `colorTheme = $state<ColorTheme>("amerta-night")` dan `visualTheme = $state<VisualTheme>(readStoredVisualTheme())`.
- Metode `setVisualTheme(theme)` langsung menulis `document.documentElement.setAttribute("data-theme", theme)` dan `localStorage.setItem("visual-theme", theme)`.
- Panggil `themeState.init()` sekali di `main.ts` sebelum mount agar tidak ada flash tema saat reload.

### 4.3. `src/lib/state/teams.svelte.ts` (Refactoring `hooks/useTeams.ts` 579 Baris)
`useTeams.ts` di `apps/web` membengkak hingga 579 baris karena banyak boilerplate React (`isMountedRef`, `isFetchingRef`, `retryTimeoutRef`, `eslint-disable react-hooks/set-state-in-effect`, dan fallback retry yang saling tumpang tindih).
Saat migrasi ke `teams.svelte.ts`:
- Gunakan class `TeamsState` singleton (`export const teamsState = new TeamsState()`) sehingga Sidebar, OnboardingHome, dan halaman Project berbagi cache tim yang sama tanpa refetch berulang saat pindah halaman.
- Pertahankan TTL cache 60 detik dan retry ringan untuk transient error/race setelah login (mengacu pada test `e2e/auth-teams-race.spec.ts`), tetapi potong log debug dan ref React yang tidak perlu (target <200 baris).
- Sediakan metode `invalidate()` saat membuat/menghapus/keluar tim.

### 4.4. Pemetaan 5 Hook Lainnya
| Hook Lama di `apps/web/src/hooks/` | Lokasi Baru di `apps/frontend` |
| --- | --- |
| `useInbox.ts` (73 baris) | `src/lib/state/inbox.svelte.ts` (dipakai Sidebar badge + `InboxPage`) |
| `useIssues.ts` (162 baris) | State lokal / helper `src/features/issues/issues.svelte.ts` (dipakai bersama oleh `backlog`, `execution`, `issues`) |
| `useTriage.ts` (107 baris) | `src/features/triage/triage.svelte.ts` |
| `useAnalytics.ts` (66 baris) | Langsung di `src/features/analytics/AnalyticsPage.svelte` |
| `useUserActivity.ts` (50 baris) | Langsung di `src/features/overview/OverviewPage.svelte` / `MemberDetailPage.svelte` |
| `usePlanningProgress.ts` (29 baris) | Langsung memakai `$derived` di `src/features/planning/PlanningPage.svelte` (tidak perlu file terpisah) |
