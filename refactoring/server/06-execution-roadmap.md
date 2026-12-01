# 06. Roadmap Eksekusi Bertahap & Verifikasi

Refactoring dilakukan secara bertahap (5 fase) agar aplikasi tetap dapat dijalankan dan diuji di setiap akhir fase, bukan menulis ulang seluruh file sekaligus lalu rusak total.

---

## Prinsip Eksekusi Aman

1. **Strangler pattern per modul**: Saat memindahkan satu modul ke `src/modules/<domain>/`, langsung ganti import-nya di `src/app.ts` dan hapus file lama milik modul tersebut (`routes`, `controllers`, `services`) setelah lolos verifikasi.
2. **Jangan ubah kontrak HTTP**: Path, HTTP method, query param, dan shape JSON response harus identik dengan sebelum refactor.
3. **Verifikasi tiap fase**: Jalankan `bun run typecheck` dan smoke test endpoint modul yang baru dipindah sebelum memulai fase berikutnya.

---

## Phase 1: Fondasi Core, Plugins, dan Konfigurasi

**Target file**:
- Buat `src/plugins/error.plugin.ts`, `src/plugins/auth.plugin.ts`, `src/plugins/team-access.plugin.ts`.
- Buat `src/lib/openrouter.ts`, rename `src/lib/userIdentity.ts` ke `src/lib/user-identity.ts`, pindahkan `JWTPayload` ke `src/lib/jwt.ts`.
- Perbarui `src/app.ts` (pasang `errorPlugin` di awal, tambahkan `"PUT"` ke CORS `methods`, lengkapi Swagger `tags`).
- Rapikan `tsconfig.json` dan `package.json`, lalu hapus `tsconfig.build.json`, `tsconfig.presentation.json`, `CHANGES.txt`.
- Hapus file mati yang pasti tidak terpakai: `src/services/issues/issue-types.ts`, `src/services/teams/README.md`, `src/services/auth/{jwt,token,refresh,logout}.service.ts`.

**Verifikasi Phase 1**:
- [ ] Server menyala tanpa error (`bun run dev`).
- [ ] `GET /`, `GET /ping`, `GET /health`, `GET /docs` merespons 200.
- [ ] Uji 2 request paralel dengan token JWT berbeda tidak saling menimpa `currentUser` (uji bug race condition lama sudah teratasi).
- [ ] Request ke endpoint tidak ada mengembalikan JSON `404` dari `errorPlugin`.

---

## Phase 2: Migrasi Modul Inti Ringan (`auth`, `users`, `inbox`, `analytics`, `triage`)

**Urutan pengerjaan** (mulai dari yang terkecil dan paling sedikit dependensi):
1. `modules/auth/` (`index.ts`, `model.ts`, `service.ts`) -> hapus file lama `auth`.
2. `modules/inbox/` (`index.ts`, `model.ts`, `service.ts`) -> hapus `inbox.routes.ts`, `inbox.controller.ts`, `services/notifications*`.
3. `modules/analytics/` (`index.ts`, `model.ts`, `service.ts`) -> hapus `analytics.routes.ts`, `analytics.controller.ts`, `services/analytics*`.
4. `modules/triage/` (`index.ts`, `model.ts`, `service.ts`) -> hapus `triage.routes.ts`, `triage.controller.ts`, `services/triage*`.
5. `modules/users/` (`index.ts`, `model.ts`, `service.ts`) -> hapus `users.routes.ts`, `users.controller.ts`, `services/users*`. (Catatan: setelah `teams` dimigrasi di Phase 3, `users/service.ts` memakai `getUserTeams` dari `modules/teams/service.ts` untuk menghapus duplikasi query).

**Verifikasi Phase 2**:
- [ ] `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` berjalan normal.
- [ ] `GET /users/me`, `PATCH /users/me`, `GET /users/me/activity` berjalan dengan `authPlugin`.
- [ ] `GET /inbox`, `PATCH /inbox/:id/read`, `PATCH /inbox/read-all` berjalan normal.
- [ ] `GET /teams/:teamSlug/analytics` dan `GET /teams/:teamSlug/triage` menolak non-member dengan `403`.
- [ ] `POST /triage/:id/accept` dan `/decline` menolak user dari luar tim pemilik issue (IDOR check).

---

## Phase 3: Migrasi Modul Inti Besar (`teams`, `issues`)

**Urutan pengerjaan**:
1. `modules/teams/` (`index.ts`, `model.ts`, `service.ts`, `members.service.ts`, `invite.service.ts`, `utils.ts`) -> hapus `teams.routes.ts`, `teams.controller.ts`, `services/teams*`.
2. Perbarui `modules/users/service.ts` agar memanggil `getUserTeams` dari `modules/teams/service.ts`.
3. `modules/issues/` (`index.ts`, `model.ts`, `service.ts`) -> hapus `issues.routes.ts`, `issues.controller.ts`, `services/issues*`, `src/types/services/issues/`.
4. Hapus folder kosong `src/controllers/`.

**Verifikasi Phase 3**:
- [ ] `GET /teams` mengembalikan array tim langsung (bukan `{ teams: [...] }`).
- [ ] Route statis `POST /teams/invitations/{preview,accept,reject}` tidak tertangkap oleh `GET /teams/:teamSlug`.
- [ ] Role guard bekerja: member biasa mendapat `403` pada `POST /teams/:teamSlug/invite`, `PATCH /teams/:teamSlug/settings`, `DELETE /teams/:teamSlug/members/:memberId`, dan `DELETE /teams/:teamSlug`.
- [ ] `GET/POST /teams/:teamSlug/issues` dan `GET/PATCH/DELETE /issues/:id` berfungsi serta menolak akses lintas tim.

---

## Phase 4: Migrasi Modul Kompleks (`planning`, `scheduling`, `requirements`, `srs`, `export`, `integrations/google-docs`)

**Urutan pengerjaan**:
1. Pindahkan `src/services/google-docs/**` + `src/types/services/docs/types.ts` ke `src/integrations/google-docs/**`, lalu hapus `src/services/google-docs.service.ts`.
2. `modules/planning/` (gabung `planning.routes.ts` + `standalone-planning.routes.ts` + `services/planning/*`).
3. `modules/scheduling/` (gabung `scheduling.routes.ts` + `services/scheduling/*` + `src/engine/scheduling.engine.ts`) -> hapus `src/engine/`.
4. `modules/requirements/` (gabung `requirements.routes.ts` + bagian requirements dari `google-docs-requirements.routes.ts` + `services/requirements/*`, pakai `lib/openrouter.ts`).
5. `modules/srs/` (gabung `srs.routes.ts` + bagian srs dari `google-docs-requirements.routes.ts` + `services/srs/*` + `src/types/services/srs/`, pakai `lib/openrouter.ts`).
6. `modules/export/` (pecah `export.routes.ts` 669 baris menjadi `index.ts`, `model.ts`, `service.ts`).
7. Hapus sisa folder lama yang sudah kosong: `src/routes/`, `src/services/`, `src/middleware/`, `src/types/`.

**Verifikasi Phase 4**:
- [ ] `POST/GET/DELETE /issues/:id/planning` menolak user di luar tim pemilik issue (`403`) dan mempertahankan merge parsial data planning.
- [ ] Seluruh 6 endpoint `/teams/:teamSlug/plannings*` (termasuk `/promote`) berjalan normal.
- [ ] `GET /teams/:teamSlug/graph`, `POST /schedule`, `POST/DELETE /dependencies` menghasilkan critical path & reschedule identik (tambahkan unit test kecil dengan `bun test` untuk `modules/scheduling/engine.ts`).
- [ ] `PUT /teams/:teamSlug/srs` lolos CORS preflight `OPTIONS` dan menyimpan dokumen SRS.
- [ ] `POST /teams/:teamSlug/requirements/ai-generate` dan `POST /teams/:teamSlug/srs/ai-generate-section` berjalan lewat `lib/openrouter.ts`.
- [ ] `GET/POST /teams/:teamSlug/{requirements,srs}/google-docs*` dan `POST /teams/:teamSlug/export/docs` berjalan tanpa regresi.

---

## Phase 5: Sapu Bersih Komentar, Log, TypeScript, dan Final Gate

**Target pekerjaan**:
1. Audit seluruh file di `src/` terhadap checklist di `05-comment-hygiene-and-typing.md`.
2. Hilangkan seluruh `@ts-ignore` tersisa dan perbaiki error `tsc --noEmit`.
3. Tambahkan minimal 2 test dasar menggunakan `bun test` di `apps/server/test/`:
   - `scheduling.engine.test.ts`: uji topological sort, deteksi cycle, dan critical path.
   - `auth-plugin.test.ts`: uji isolasi request paralel (tidak ada kebocoran `currentUser` antar request) dan reject token tidak valid.
4. Uji adapter serverless `api/index.ts` (pastikan import `../src/app` tetap berjalan normal untuk deployment Vercel).

### Final Definition of Done
- [ ] `bun run typecheck` lulus dengan **0 error** (`strict: true`, 0 `@ts-ignore`).
- [ ] `bun test` lulus 100%.
- [ ] Tidak ada lagi folder legacy (`src/routes`, `src/controllers`, `src/services`, `src/middleware`, `src/engine`, `src/types`) dan tidak ada file kosong/mati.
- [ ] Seluruh 49 endpoint teruji kompatibel dengan `apps/web`.
- [ ] Seluruh file lolos Delivery Gate komentar di `05-comment-hygiene-and-typing.md`.
