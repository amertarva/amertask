# 00. Audit Overview & Ruang Lingkup Refactoring `apps/server`

Dokumen ini menjadi titik awal refactoring backend `apps/server` (ElysiaJS + Bun + Supabase). Seluruh temuan berasal dari audit langsung terhadap kode sumber, pedoman di `docs/ponytail.md`, `docs/ANTI_SLOP_CODE.md`, dan dokumentasi resmi ElysiaJS (Context7: `/websites/elysiajs` dan `/elysiajs/skills`).

---

## 1. Ringkasan Kondisi Saat Ini

| Metrik | Jumlah Saat Ini | Catatan |
| --- | ---: | --- |
| File TypeScript (`src/` + `api/`) | 93 file | Banyak file barrel tipis, file duplikat, dan 1 file kosong (0 byte) |
| Route files (`src/routes/`) | 14 file | 49 endpoint HTTP; 12 dari 14 file menyalin ulang auth secara inline |
| Controller files (`src/controllers/`) | 7 file | Hanya mencakup separuh fitur; seluruh parameter bertipe `any` |
| File di `src/services/` | 45 file | Campuran barrel root (`*.service.ts`) + subfolder + 1 `README.md` (351 baris) |
| Penggunaan `any` (`: any` / `as any`) | 231 titik | Menutup bug tipe dan memutus type inference Elysia |
| Komentar `@ts-ignore` | 64 titik | Mayoritas di query Supabase dan object spread |
| Panggilan `console.log/warn/error` | 154 titik | Banyak berisi emoji dekoratif (`🔐`, `✅`, `❌`, `⚠️`) pada setiap request |
| File konfigurasi `tsconfig*.json` | 3 file | `tsconfig.json` berisi 83 baris komentar template default dari 108 baris |

---

## 2. Daftar Dokumen Refactoring

Dokumentasi refactoring dipecah menjadi 7 bagian agar mudah dieksekusi bertahap:

1. `00-audit-overview.md` (dokumen ini): Temuan audit, isu kritis, prinsip refactoring, dan batasan.
2. `01-folder-architecture.md`: Blueprint struktur folder baru (Feature-Based Modules), peta migrasi file 1-ke-1, dan daftar file yang dihapus.
3. `02-core-plugins-and-config.md`: Desain ulang `app.ts`, plugin `auth` & `team-access`, konsolidasi `lib/`, serta perapihan `tsconfig.json` dan `package.json`.
4. `03-modules-core-domains.md`: Panduan migrasi modul `auth`, `users`, `teams`, `issues`, `triage`, `inbox`, dan `analytics`.
5. `04-modules-planning-srs-export.md`: Panduan migrasi modul kompleks (`planning`, `scheduling`, `requirements`, `srs`, `export`, dan `integrations/google-docs`).
6. `05-comment-hygiene-and-typing.md`: Standar komentar ringkas (`ANTI_SLOP_CODE.md` & `ponytail.md`), pembersihan log, dan perbaikan TypeScript.
7. `06-execution-roadmap.md`: Urutan eksekusi bertahap (Phase 1 sampai Phase 5) dan checklist verifikasi.

---

## 3. Temuan Kritis yang Wajib Diperbaiki

### 3.1. Race Condition Autentikasi pada `src/middleware/auth.ts`
`authMiddleware` saat ini menyimpan payload JWT user ke `app.state("currentUser")` (`store`):

```ts
// Pola lama di src/middleware/auth.ts (BERBAHAYA)
.state("currentUser", null as any)
.onBeforeHandle(async ({ headers, store }) => {
  (store as any).currentUser = payload;
})
```

Di ElysiaJS, `store` adalah objek global singleton yang dipakai bersama oleh seluruh request paralel. Jika User A dan User B mengirim request bersamaan, `store.currentUser` milik User A dapat tertimpa oleh User B. Solusinya adalah memakai Elysia `macro` + `resolve` (per-request context), bukan `.state()`.

### 3.2. Posisi `.onError()` di `src/app.ts`
Pada `src/app.ts`, `.onError(...)` didaftarkan di bagian paling akhir setelah semua `.use(...Routes)`. Sesuai dokumentasi resmi ElysiaJS (Context7), `onError` harus didaftarkan **sebelum** handler/plugin route (atau sebagai plugin error dengan scope `{ as: "global" }`) agar seluruh error terformat seragam.

### 3.3. Middleware Tidak Terpakai & Duplikasi Auth/RBAC
- `src/middleware/teamAccess.ts` (125 baris) **tidak pernah diimpor oleh satu pun route**.
- `src/middleware/auth.ts` hanya dipakai di `auth.routes.ts` dan `inbox.routes.ts`.
- 12 route lainnya menyalin ulang `verifyJWT` dan fungsi `resolveTeamAccess` secara inline, dengan perilaku error yang tidak seragam (ada yang melempar `AppError`, ada yang mengembalikan `{ error: "UNAUTHORIZED" }` manual).

### 3.4. Celah Otorisasi Tim (IDOR)
Pada `src/routes/planning.routes.ts` (`/issues/:id/planning`), endpoint hanya memeriksa apakah token JWT valid tanpa memverifikasi apakah user adalah anggota tim pemilik issue `:id`. Hal serupa perlu diperiksa pada endpoint single-resource `/issues/:id` dan `/triage/:id`.

### 3.5. File Mati & Duplikasi Modul
- `CHANGES.txt` menyatakan tabel `refresh_tokens` sudah dihapus dan refresh token bersifat stateless. Namun `src/services/auth/token.service.ts`, `refresh.service.ts`, `logout.service.ts`, dan `jwt.service.ts` (duplikat `src/lib/jwt.ts`) masih tersimpan dan masih melakukan query ke tabel `refresh_tokens`.
- `src/services/issues/issue-types.ts` adalah file kosong 0 byte.
- Klien OpenRouter + daftar `FALLBACK_MODELS` disalin penuh di dua tempat: `src/services/requirements/ai-generate.service.ts` dan `src/services/srs/srs-ai.service.ts`.
- `src/routes/export.routes.ts` menumpuk 669 baris (auth, akses tim, query Supabase, transformasi data, dan orkestrasi Google Docs dalam satu file route).

---

## 4. Prinsip Refactoring

Seluruh pekerjaan refactoring wajib mematuhi empat prinsip berikut:

1. **Zero Breaking Change pada Kontrak HTTP**: Hasil audit menunjukkan `apps/web` tidak mengimpor file TypeScript dari `apps/server`. Semua komunikasi lewat HTTP. Selama path URL, method HTTP, status code, dan struktur JSON response dipertahankan, internal `apps/server/src` aman ditata ulang.
2. **ElysiaJS Idiomatic (Context7)**: Instance `Elysia` berperan langsung sebagai controller. Hapus folder `controllers/` terpisah dan hindari anotasi `(ctx: any)`. Validasi request dan tipe diturunkan dari satu sumber di `model.ts`.
3. **Pragmatis & Minimalis (`docs/ponytail.md`)**: Penghapusan lebih baik daripada penambahan. Tidak membuat abstract class, dependency injection container, repository wrapper, atau konfigurasi "untuk nanti" yang tidak diminta.
4. **Komentar Ringkas (`docs/ANTI_SLOP_CODE.md`)**: Hapus banner dekoratif, narasi `Step 1..N`, JSDoc yang hanya mengulang nama fungsi, dan emoji log. Sisakan komentar satu baris hanya untuk menjelaskan alasan (`why`) yang tidak terlihat dari kode.

---

## 5. Daftar Kontrak Endpoint yang Harus Tetap Kompatibel

Seluruh 49 endpoint berikut (plus `/`, `/ping`, `/health`, `/docs`) tidak boleh berubah path maupun method-nya:

| Grup | Endpoint |
| --- | --- |
| System | `GET /`, `GET /ping`, `GET /health`, `GET /docs` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` |
| Users | `GET /users/me`, `PATCH /users/me`, `GET /users/me/activity` |
| Teams | `GET /teams`, `POST /teams`, `GET /teams/:teamSlug`, `DELETE /teams/:teamSlug`, `GET /teams/:teamSlug/settings`, `PATCH /teams/:teamSlug/settings`, `GET /teams/:teamSlug/members`, `GET /teams/:teamSlug/members/:memberId`, `DELETE /teams/:teamSlug/members/:memberId`, `POST /teams/:teamSlug/leave`, `POST /teams/:teamSlug/invite`, `POST /teams/invitations/preview`, `POST /teams/invitations/accept`, `POST /teams/invitations/reject` |
| Issues | `GET /teams/:teamSlug/issues`, `POST /teams/:teamSlug/issues`, `GET /issues/:id`, `PATCH /issues/:id`, `DELETE /issues/:id` |
| Triage | `GET /teams/:teamSlug/triage`, `POST /triage/:id/accept`, `POST /triage/:id/decline` |
| Planning | `POST /issues/:id/planning`, `GET /issues/:id/planning`, `DELETE /issues/:id/planning`, `GET /teams/:teamSlug/plannings`, `POST /teams/:teamSlug/plannings`, `GET /teams/:teamSlug/plannings/:number`, `PATCH /teams/:teamSlug/plannings/:planningId`, `DELETE /teams/:teamSlug/plannings/:planningId`, `POST /teams/:teamSlug/plannings/:planningId/promote` |
| Scheduling | `GET /teams/:teamSlug/graph`, `POST /teams/:teamSlug/schedule`, `POST /teams/:teamSlug/dependencies`, `DELETE /teams/:teamSlug/dependencies` |
| Requirements | `GET /teams/:teamSlug/requirements`, `POST /teams/:teamSlug/requirements`, `PATCH /teams/:teamSlug/requirements/:id`, `DELETE /teams/:teamSlug/requirements/:id`, `POST /teams/:teamSlug/requirements/ai-generate`, `GET /teams/:teamSlug/requirements/google-docs`, `POST /teams/:teamSlug/requirements/google-docs/copy` |
| SRS | `GET /teams/:teamSlug/srs`, `PUT /teams/:teamSlug/srs`, `POST /teams/:teamSlug/srs/ai-generate-section`, `GET /teams/:teamSlug/srs/google-docs`, `POST /teams/:teamSlug/srs/google-docs/copy` |
| Export | `POST /teams/:teamSlug/export/docs` |
| Inbox | `GET /inbox`, `PATCH /inbox/:id/read`, `PATCH /inbox/read-all` |
| Analytics | `GET /teams/:teamSlug/analytics` |
