# 01. Arsitektur Folder Target & Peta Migrasi File

Dokumen ini menetapkan struktur folder baru untuk `apps/server` dengan pola **Feature-Based Modules** sesuai dokumentasi resmi ElysiaJS (Context7: `/websites/elysiajs` dan `/elysiajs/skills`) dan prinsip kesederhanaan di `docs/ponytail.md`.

---

## 1. Struktur Folder Target

```text
apps/server/
  api/
    index.ts                       # Adapter Vercel serverless (tidak diubah kontraknya)
  src/
    app.ts                         # Komposisi Elysia: error plugin, cors, swagger, health, mount modules
    index.ts                       # Entrypoint Bun server (listen saat non-Vercel)

    plugins/
      error.plugin.ts              # Global onError + registrasi AppError (dipasang pertama)
      auth.plugin.ts               # Macro auth pakai resolve() (menggantikan global state)
      team-access.plugin.ts        # Helper/macro resolusi teamSlug + role membership

    lib/
      errors.ts                    # AppError & factory errors.*
      jwt.ts                       # Satu sumber kebenaran signJWT, verifyJWT, generateTokens
      supabase.ts                  # Supabase service & anon client + health check
      user-identity.ts             # resolveCandidateUserIds & resolveExistingUserId
      openrouter.ts                # Shared OpenRouter client + fallback models

    integrations/
      google-docs/                 # Klien & penulis dokumen eksternal Google Docs API
        index.ts
        auth.ts
        constants.ts
        document.ts
        tabs.ts
        table.ts
        utils.ts
        types.ts                   # Dipindah dari src/types/services/docs/types.ts
        requirements-sync.ts       # Rename dari requirements.ts agar tidak bentrok dengan export/
        writers/                   # Rename dari export/ agar jelas perannya sebagai writer
          section.ts
          subsection.ts
          text.ts
          backlog.ts
          planning.ts
          execution.ts
          requirements.ts
          srs.ts

    modules/
      auth/
        index.ts                   # Elysia controller (/auth)
        model.ts                   # Schema t + derived types
        service.ts                 # register, login, password hashing

      users/
        index.ts                   # Elysia controller (/users)
        model.ts
        service.ts                 # profile (gabung dengan tim) & activity

      teams/
        index.ts                   # Elysia controller (/teams)
        model.ts                   # Schema t + types (serap teams-types.ts)
        service.ts                 # Query & mutasi tim (CRUD + stats)
        members.service.ts         # Daftar, detail, hapus member, leave team
        invite.service.ts          # Buat, preview, accept, reject undangan
        utils.ts                   # Helper invite & role priority

      issues/
        index.ts                   # Elysia controller (/teams/:teamSlug/issues & /issues/:id)
        model.ts
        service.ts                 # Query & mutasi issue

      triage/
        index.ts                   # Elysia controller (/teams/:teamSlug/triage & /triage/:id)
        model.ts
        service.ts                 # List untriaged, accept, decline

      planning/
        index.ts                   # Gabung /issues/:id/planning & /teams/:teamSlug/plannings
        model.ts
        service.ts                 # CRUD standalone planning, promote, dan issue planning upsert

      scheduling/
        index.ts                   # Elysia controller (/teams/:teamSlug/graph, /schedule, /dependencies)
        model.ts
        service.ts                 # Orkestrasi DB + pemanggilan engine
        engine.ts                  # Dipindah dari src/engine/scheduling.engine.ts

      requirements/
        index.ts                   # CRUD requirements, AI generate, dan sync Google Docs requirements
        model.ts
        service.ts                 # Query & mutasi requirements
        ai.service.ts              # Prompt & parsing AI requirements (pakai lib/openrouter.ts)

      srs/
        index.ts                   # GET/PUT SRS, AI generate section, dan sync Google Docs SRS
        model.ts                   # Schema t + tipe SrsDocument (serap types/services/srs/srs.ts)
        service.ts                 # getSrsWithRequirements & upsertSrs
        ai.service.ts              # Prompt & parsing AI SRS (pakai lib/openrouter.ts)

      export/
        index.ts                   # Elysia controller (POST /teams/:teamSlug/export/docs)
        model.ts                   # Schema body & tipe konteks export
        service.ts                 # Query data tim/issue/planning/req/srs + panggil integrations/google-docs

      inbox/
        index.ts                   # Elysia controller (/inbox)
        model.ts
        service.ts                 # In-memory notifications store + operasi baca/tandai

      analytics/
        index.ts                   # Elysia controller (/teams/:teamSlug/analytics)
        model.ts
        service.ts                 # Query issues + kalkulasi summary, breakdown, trend

  .env.example
  .gitignore
  package.json
  README.md
  tsconfig.json                    # Satu tsconfig bersih (hapus .build & .presentation)
  vercel.json
```

---

## 2. Konvensi Peran File di Setiap Modul

Mengikuti panduan resmi ElysiaJS (Context7):

1. **`index.ts` (Elysia Controller)**:
   - Hanya menangani HTTP: definisi prefix/route, guard plugin (`auth`, `teamAccess`), schema validasi dari `model.ts`, dan pemetaan parameter ke `service.ts`.
   - Tidak boleh berisi query Supabase langsung atau helper `verifyJWT` manual.
   - Jangan meneruskan objek `Context` utuh ke service; kirim nilai yang dibutuhkan saja (`teamId`, `userId`, `body`).
2. **`model.ts` (API Contract & Types)**:
   - Mendefinisikan schema validasi menggunakan `t` dari `elysia`.
   - Menurunkan tipe TypeScript dari schema menggunakan `Static<typeof Schema>` atau `UnwrapSchema` agar schema validasi dan tipe TS tidak pernah tidak sinkron.
   - Modul sangat kecil (mis. 1 sampai 2 route sederhana) boleh menaruh schema inline di `index.ts` jika membuat file `model.ts` hanya berisi <15 baris.
3. **`service.ts` (Business Logic & Data Access)**:
   - Terpisah dari Elysia HTTP context (fungsi TypeScript murni yang menerima argumen eksplisit dan melempar `errors.*` dari `lib/errors.ts`).
   - Tidak membuat file barrel root (`*.service.ts`) terpisah di luar folder modul.
   - Hanya pecah menjadi beberapa file (`members.service.ts`, `invite.service.ts`, `ai.service.ts`, `engine.ts`) jika satu file melebihi ~250 baris atau punya tanggung jawab domain yang jelas berbeda.

---

## 3. Peta Migrasi File (Lama ke Baru)

### Core, Middleware, Lib, dan Config

| Path Lama | Path Baru / Tindakan |
| --- | --- |
| `src/app.ts` | `src/app.ts` (urutkan `errorPlugin` di awal, mount dari `src/modules/*`) |
| `src/index.ts` | `src/index.ts` (pertahankan) |
| `api/index.ts` | `api/index.ts` (pertahankan, kurangi log verbose bila perlu) |
| `src/middleware/auth.ts` | `src/plugins/auth.plugin.ts` (tulis ulang pakai `macro` + `resolve`) |
| `src/middleware/teamAccess.ts` | `src/plugins/team-access.plugin.ts` (perbaiki & aktifkan di semua route tim) |
| (baru) | `src/plugins/error.plugin.ts` (ekstrak `.onError()` dari `src/app.ts`) |
| `src/lib/errors.ts` | `src/lib/errors.ts` (pertahankan) |
| `src/lib/jwt.ts` | `src/lib/jwt.ts` (pertahankan sebagai satu-satunya modul JWT) |
| `src/lib/supabase.ts` | `src/lib/supabase.ts` (pertahankan, hapus emoji/komentar berlebih) |
| `src/lib/userIdentity.ts` | `src/lib/user-identity.ts` (seragamkan kebab-case) |
| (baru) | `src/lib/openrouter.ts` (ekstrak duplikasi OpenRouter dari `requirements` & `srs`) |

### Modul Domain

| Path Lama | Path Baru |
| --- | --- |
| `routes/auth.routes.ts` + `controllers/auth.controller.ts` | `modules/auth/index.ts` + `modules/auth/model.ts` |
| `services/auth.service.ts` + `services/auth/{login,register,password}.service.ts` | `modules/auth/service.ts` |
| `routes/users.routes.ts` + `controllers/users.controller.ts` | `modules/users/index.ts` + `modules/users/model.ts` |
| `services/users.service.ts` + `services/users/{users-profile,users-activity}.service.ts` | `modules/users/service.ts` |
| `routes/teams.routes.ts` + `controllers/teams.controller.ts` | `modules/teams/index.ts` + `modules/teams/model.ts` |
| `services/teams/{teams-query,teams-mutate}.service.ts` | `modules/teams/service.ts` |
| `services/teams/teams-members.service.ts` | `modules/teams/members.service.ts` |
| `services/teams/teams-invite.service.ts` | `modules/teams/invite.service.ts` |
| `services/teams/teams-utils.ts` | `modules/teams/utils.ts` |
| `services/teams/teams-types.ts` | Diserap ke `modules/teams/model.ts` |
| `routes/issues.routes.ts` + `controllers/issues.controller.ts` | `modules/issues/index.ts` + `modules/issues/model.ts` |
| `services/issues.service.ts` + `services/issues/{issues-query,issues-mutate}.service.ts` | `modules/issues/service.ts` |
| `routes/triage.routes.ts` + `controllers/triage.controller.ts` | `modules/triage/index.ts` + `modules/triage/model.ts` |
| `services/triage.service.ts` + `services/triage/{triage-query,triage-accept,triage-decline}.service.ts` | `modules/triage/service.ts` |
| `routes/planning.routes.ts` + `routes/standalone-planning.routes.ts` | `modules/planning/index.ts` + `modules/planning/model.ts` |
| `services/planning/{planning-query,planning-mutate}.service.ts` | `modules/planning/service.ts` |
| `routes/scheduling.routes.ts` | `modules/scheduling/index.ts` + `modules/scheduling/model.ts` |
| `services/scheduling/scheduling.service.ts` | `modules/scheduling/service.ts` |
| `engine/scheduling.engine.ts` | `modules/scheduling/engine.ts` |
| `routes/requirements.routes.ts` + bagian requirements dari `routes/google-docs-requirements.routes.ts` | `modules/requirements/index.ts` + `modules/requirements/model.ts` |
| `services/requirements.service.ts` + `services/requirements/{requirements-query,requirements-mutate}.service.ts` | `modules/requirements/service.ts` |
| `services/requirements/ai-generate.service.ts` | `modules/requirements/ai.service.ts` |
| `routes/srs.routes.ts` + bagian srs dari `routes/google-docs-requirements.routes.ts` | `modules/srs/index.ts` + `modules/srs/model.ts` |
| `services/srs.service.ts` + `services/srs/srs.service.ts` | `modules/srs/service.ts` |
| `services/srs/srs-ai.service.ts` | `modules/srs/ai.service.ts` |
| `routes/export.routes.ts` (669 baris) | `modules/export/{index.ts, model.ts, service.ts}` |
| `services/google-docs.service.ts` + `services/google-docs/**` | `integrations/google-docs/**` |
| `routes/inbox.routes.ts` + `controllers/inbox.controller.ts` | `modules/inbox/index.ts` + `modules/inbox/model.ts` |
| `services/notifications.service.ts` + `services/notifications/*` | `modules/inbox/service.ts` |
| `routes/analytics.routes.ts` + `controllers/analytics.controller.ts` | `modules/analytics/index.ts` + `modules/analytics/model.ts` |
| `services/analytics.service.ts` + `services/analytics/*` | `modules/analytics/service.ts` |

---

## 4. Daftar File & Folder yang Dihapus

| Target Penghapusan | Alasan |
| --- | --- |
| `src/controllers/` (seluruh folder) | Digantikan oleh Elysia controller langsung di `modules/<domain>/index.ts` |
| `src/routes/` (seluruh folder setelah migrasi) | Dipindahkan ke `modules/<domain>/index.ts` |
| `src/services/` (seluruh folder setelah migrasi) | Dipindahkan ke `modules/<domain>/service.ts` dan `integrations/google-docs/` |
| `src/engine/` (seluruh folder setelah migrasi) | Hanya berisi 1 file; dipindahkan ke `modules/scheduling/engine.ts` |
| `src/middleware/` (seluruh folder setelah migrasi) | Digantikan `src/plugins/` |
| `src/types/` (seluruh folder setelah migrasi) | Tipe domain dipindah ke `model.ts` masing-masing modul; tipe shared JWT tetap dekat `lib/jwt.ts` |
| `src/services/issues/issue-types.ts` | File kosong 0 byte |
| `src/services/auth/jwt.service.ts` | Duplikat `src/lib/jwt.ts`, tidak dipakai controller |
| `src/services/auth/token.service.ts` | Dead code: query ke tabel `refresh_tokens` yang sudah dihapus |
| `src/services/auth/refresh.service.ts` | Dead code: refresh token sudah stateless di `auth` |
| `src/services/auth/logout.service.ts` | Dead code: logout sudah stateless |
| `src/services/teams/README.md` | Dokumentasi 351 baris yang tersimpan di dalam folder source code |
| `apps/server/CHANGES.txt` | Catatan migrasi historis v3 yang sudah usang |
| `apps/server/tsconfig.build.json` | Redundan; cukup satu `tsconfig.json` |
| `apps/server/tsconfig.presentation.json` | Workaround sementara presentasi yang mematikan semua strict check |

---

## 5. Aturan Penamaan

- Nama file memakai **kebab-case**: `auth.plugin.ts`, `team-access.plugin.ts`, `user-identity.ts`, `members.service.ts`.
- Nama export Elysia instance per modul konsisten: `authModule`, `usersModule`, `teamsModule`, `issuesModule`, `triageModule`, `planningModule`, `schedulingModule`, `requirementsModule`, `srsModule`, `exportModule`, `inboxModule`, `analyticsModule`.
- Hindari folder dengan satu file saja jika file tersebut hanya dipakai oleh satu modul (contoh: `src/engine/scheduling.engine.ts` cukup berada di `src/modules/scheduling/engine.ts`).
