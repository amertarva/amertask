# 02. Core Plugins, Shared Lib, dan Konfigurasi

Dokumen ini merinci perbaikan fondasi `apps/server`: penanganan error global, plugin autentikasi dan akses tim berbasis ElysiaJS `macro` (Context7), perapihan folder `src/lib/`, serta penyederhanaan `tsconfig.json` dan `package.json`.

---

## 1. Error Plugin (`src/plugins/error.plugin.ts`)

### Masalah Lama
- Di `src/app.ts`, `.onError(...)` diletakkan di baris paling bawah setelah semua `.use(...Routes)`. Menurut dokumentasi resmi ElysiaJS (Context7), `onError` harus dipasang sebelum route atau diberi scope `as: "global"` agar konsisten menangkap error dari seluruh plugin route.
- Banyak route lama (`planning.routes.ts`, `scheduling.routes.ts`, `requirements.routes.ts`, `srs.routes.ts`, `export.routes.ts`) membungkus handler dengan `try/catch` dan mengembalikan format error berbeda-beda (`{ error: "UNAUTHORIZED" }`, `{ error: message }`, atau `AppError`).

### Desain Baru
Pisahkan error handler ke `src/plugins/error.plugin.ts` dengan `{ as: "global" }` dan pasang **paling awal** di `src/app.ts`:

```ts
import { Elysia } from "elysia";
import { AppError } from "../lib/errors";

export const errorPlugin = new Elysia({ name: "error-handler" })
  .error({ AppError })
  .onError({ as: "global" }, ({ code, error, set }) => {
    set.headers["content-type"] = "application/json";

    if (error instanceof AppError) {
      set.status = error.statusCode;
      return {
        error: error.code,
        message: error.message,
        statusCode: error.statusCode,
      };
    }

    if (code === "VALIDATION") {
      set.status = 400;
      return {
        error: "VALIDATION_ERROR",
        message: error instanceof Error ? error.message : "Validation error",
        statusCode: 400,
      };
    }

    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        error: "NOT_FOUND",
        message: "Endpoint tidak ditemukan",
        statusCode: 404,
      };
    }

    console.error("[error]", code, error instanceof Error ? error.message : error);
    set.status = 500;
    const isProd = process.env.NODE_ENV === "production";
    return {
      error: "INTERNAL_ERROR",
      message: isProd
        ? "Terjadi kesalahan server"
        : error instanceof Error
          ? error.message
          : "Terjadi kesalahan server",
      statusCode: 500,
      ...(!isProd && {
        details: error instanceof Error ? error.stack : String(error),
      }),
    };
  });
```

**Dampak langsung**:
- Handler route tidak perlu lagi `try/catch` generik hanya untuk memetakan `AppError` ke `set.status`. Cukup lempar `errors.badRequest(...)`, `errors.unauthorized(...)`, `errors.forbidden(...)`, atau `errors.notFound(...)`.
- Format response error JSON tetap 100% kompatibel dengan kontrak lama (`{ error, message, statusCode }`).

---

## 2. Auth Plugin (`src/plugins/auth.plugin.ts`)

### Masalah Lama
- `src/middleware/auth.ts` memakai `.state("currentUser", null as any)` yang bersifat global singleton antar request (race condition).
- 12 route tidak memakai middleware ini dan menyalin ulang parsing `Bearer` + `verifyJWT`.

### Desain Baru (ElysiaJS `macro` + `resolve`)
Sesuai dokumentasi Context7 ElysiaJS (`/websites/elysiajs` bagian macro & plugin scoping), gunakan plugin bernama unik dengan `macro`:

```ts
import { Elysia } from "elysia";
import { verifyJWT, type JWTPayload } from "../lib/jwt";
import { errors } from "../lib/errors";

export async function authenticateHeader(
  authHeader?: string,
): Promise<JWTPayload> {
  if (!authHeader?.startsWith("Bearer ")) {
    throw errors.unauthorized("Token tidak ditemukan");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw errors.unauthorized("Format token tidak valid");
  }

  try {
    return await verifyJWT(token);
  } catch {
    throw errors.unauthorized("Token tidak valid atau kedaluwarsa");
  }
}

export const authPlugin = new Elysia({ name: "auth-plugin" }).macro({
  auth: {
    async resolve({ headers }) {
      const currentUser = await authenticateHeader(headers.authorization);
      return { currentUser };
    },
  },
});
```

### Cara Pemakaian di Modul
```ts
export const usersModule = new Elysia({ prefix: "/users" })
  .use(authPlugin)
  .get("/me", ({ currentUser }) => getUserProfile(currentUser.sub, currentUser.email), {
    auth: true,
  });
```

**Keunggulan**:
- `currentUser` bertipe penuh `JWTPayload` secara otomatis di handler tanpa `any` dan tanpa menyentuh global `store`.
- Elysia melakukan deduplikasi plugin berdasarkan `name: "auth-plugin"` meskipun di-`.use()` di banyak modul.

---

## 3. Team Access Plugin (`src/plugins/team-access.plugin.ts`)

### Masalah Lama
- `src/middleware/teamAccess.ts` tidak dipakai sama sekali.
- Fungsi `resolveTeamAccess` disalin ke minimal 5 file route (`teams`, `issues`, `triage`, `analytics`, `standalone-planning`), plus versi manual di `export`, `requirements`, `srs`, `scheduling`, `google-docs-requirements`.
- `rolePriority` (`owner: 4, pm: 3, admin: 2, member: 1`) juga diduplikasi di banyak tempat.

### Desain Baru
Buat satu sumber kebenaran di `src/plugins/team-access.plugin.ts` dengan dua fungsi helper + satu macro Elysia:

1. **Tipe & konstanta bersama**:
   - `export type TeamRole = "owner" | "pm" | "admin" | "member";`
   - `export const ROLE_PRIORITY: Record<TeamRole, number> = { owner: 4, pm: 3, admin: 2, member: 1 };`
   - `export function resolveHighestRole(roles: string[]): TeamRole`
2. **`resolveTeamAccessBySlug(teamSlug: string, user: JWTPayload)`**:
   - Cari tim berdasarkan `slug` (case-insensitive via `.ilike("slug", teamSlug)`).
   - Resolusi `candidateUserIds` via `resolveCandidateUserIds(user.sub, user.email)`.
   - Jika `candidateUserIds.includes(team.owner_id)` kembalikan `{ teamId: team.id, teamSlug, userRole: "owner" }`.
   - Jika tidak, cek `team_members` untuk `(team_id, user_id in candidateUserIds)` dan pilih role tertinggi. Jika kosong, lempar `errors.forbidden("Anda tidak memiliki akses ke tim ini")`.
3. **`assertTeamAccessByTeamId(teamId: string, user: JWTPayload)`**:
   - Dipakai untuk endpoint berbasis ID resource (`/issues/:id`, `/issues/:id/planning`, `/triage/:id/accept`, `/triage/:id/decline`) agar menutup celah IDOR yang sebelumnya ada di `planning.routes.ts`.
4. **Elysia Macro `teamAccess`**:
   - Bergantung pada `authPlugin`, membaca `params.teamSlug` dan `headers.authorization`, lalu mengembalikan `{ currentUser, teamId, teamSlug, userRole }`.
   - Opsi role opsional (mis. `teamAccess: { roles: ["owner", "admin", "pm"] }` atau `teamAccess: true`) agar guard role untuk mutasi sensitif (`invite`, `removeMember`, `updateSettings`, `deleteTeam`) deklaratif dan tidak berulang di tiap handler.

```ts
// Contoh penggunaan di modul tim
export const analyticsModule = new Elysia({ prefix: "/teams/:teamSlug/analytics" })
  .use(teamAccessPlugin)
  .get(
    "/",
    ({ teamId, query }) => getTeamAnalytics(teamId, query.from, query.to),
    { teamAccess: true, query: AnalyticsModel.Query },
  );
```

---

## 4. Perapihan `src/lib/`

| File | Perubahan |
| --- | --- |
| `src/lib/errors.ts` | Pertahankan apa adanya; hapus komentar header generik jika tidak perlu. |
| `src/lib/jwt.ts` | Pindahkan definisi `JWTPayload` ke sini (dari `src/types/index.ts`) agar `lib/jwt.ts` mandiri. Hapus duplikat `src/services/auth/jwt.service.ts`. |
| `src/lib/supabase.ts` | Pertahankan logika init & proxy safety; hapus emoji pada `console.warn/error` dan hapus komentar obvious (`// Helper to check if Supabase is configured`). |
| `src/lib/user-identity.ts` | Rename dari `userIdentity.ts` ke kebab-case; hapus emoji di `console.warn` dan ganti `(user: any)` dengan tipe eksplisit `{ id: string }`. |
| `src/lib/openrouter.ts` (baru) | Ekstrak `DEFAULT_OPENROUTER_MODEL`, `FALLBACK_MODELS`, dan fungsi `callOpenRouterWithFallback({ systemPrompt, userPrompt, maxTokens, temperature })` yang saat ini diduplikasi di `requirements/ai-generate.service.ts` dan `srs/srs-ai.service.ts`. |

### Kontrak `src/lib/openrouter.ts`
Hanya menyimpan mekanisme HTTP request ke OpenRouter + fallback model + ekstraksi teks respons. Prompt bisnis dan parsing JSON tetap berada di masing-masing modul (`modules/requirements/ai.service.ts` dan `modules/srs/ai.service.ts`) sesuai prinsip `ponytail.md` (jangan membuat abstraksi generik berlebihan).

---

## 5. Komposisi `src/app.ts`

Urutan registrasi di `src/app.ts` setelah refactor:

```ts
export const app = new Elysia()
  .use(errorPlugin)
  .use(
    cors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : false,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    }),
  )
  .use(swagger({ /* lengkapi tags untuk seluruh 12 modul */ }))
  .get("/", () => ({ message: "Amertask API", version: "1.1.0", status: "running" }))
  .get("/ping", () => "pong")
  .get("/health", getHealthStatus)
  .use(authModule)
  .use(usersModule)
  .use(teamsModule)
  .use(issuesModule)
  .use(triageModule)
  .use(planningModule)
  .use(schedulingModule)
  .use(requirementsModule)
  .use(srsModule)
  .use(exportModule)
  .use(inboxModule)
  .use(analyticsModule);
```

Catatan perbaikan kecil di `src/app.ts`:
- Tambahkan `"PUT"` ke `cors.methods` karena endpoint `PUT /teams/:teamSlug/srs` menggunakan method `PUT` (sebelumnya `PUT` tidak masuk daftar `methods` di CORS!).
- Lengkapi daftar Swagger `tags` agar mencakup `Planning`, `Scheduling`, `Requirements`, `SRS`, dan `Export` (sebelumnya hanya 7 tag).
- Ekstrak fungsi `getHealthStatus()` singkat di dalam `app.ts` agar blok deklarasi `app` tetap bersih dan mudah dibaca dalam satu layar.

---

## 6. Perapihan Konfigurasi (`tsconfig.json` & `package.json`)

### `tsconfig.json`
Hapus `tsconfig.build.json` dan `tsconfig.presentation.json`. Bersihkan 83 baris komentar template di `tsconfig.json` menjadi konfigurasi ringkas:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "types": ["bun-types"],
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src/**/*", "api/**/*"],
  "exclude": ["node_modules"]
}
```

### `package.json`
Kembalikan script `typecheck` yang sebenarnya dan hapus workaround presentasi:

```json
{
  "scripts": {
    "dev": "bun run --watch src/index.ts",
    "start": "bun run src/index.ts",
    "typecheck": "tsc --noEmit",
    "test": "bun test"
  }
}
```

Catatan: Pin versi `"elysia"` ke rentang semver (mis. `"^1.x.x"` sesuai lockfile aktual saat eksekusi) daripada `"latest"` agar build reproducible di lokal dan Vercel.
