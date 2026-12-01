# AGENTS.md: Panduan Eksekusi Refactoring & Migrasi Amertask

Dokumen ini adalah titik masuk utama (**single entry point**) bagi AI coding agent yang ditugaskan mengerjakan refactoring backend (`apps/server`) serta migrasi dan redesign mobile-first frontend (`apps/web` -> `apps/frontend`).

Baca dokumen ini terlebih dahulu sebelum mengubah satu baris kode pun.

---

## 1. Peta Dokumentasi Proyek

Seluruh spesifikasi dipecah ke dalam 4 folder berikut:

| Folder                | Peran                                                                                                                                                         | Jumlah File               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `docs/`               | Aturan kualitas wajib: `ponytail.md` (pragmatis, kode minimal), `ANTI_SLOP_CODE.md` (komentar ringkas), `ANTISLOP-ID.md` (anti AI slop UI/UX & Delivery Gate) | 3 aturan inti             |
| `refactoring/server/` | Refactoring backend `apps/server` (ElysiaJS + Bun + Supabase) ke Feature-Based Modules                                                                        | 7 file (`00` sampai `06`) |
| `refactoring/web/`    | Arsitektur & migrasi `apps/web` (Next.js 16) ke `apps/frontend` (Vite 8 + Svelte 5 SPA)                                                                       | 8 file (`00` sampai `07`) |
| `refactoring/design/` | Spesifikasi redesign **Mobile-First** (`shadcn-svelte` + Tailwind v4 + `@lucide/svelte`, Light & Dark mode)                                                   | 7 file (`00` sampai `06`) |

---

## 2. Mulai dari Mana? (Urutan Pengerjaan Wajib)

Kerjakan secara berurutan dari **Tahap 0 -> Track 1 -> Track 2 -> Track 3**. Jangan melompati fase atau mencampur perubahan backend dan frontend dalam satu commit besar.

### Tahap 0: Preflight (Wajib Sebelum Coding)

1. Baca penuh `docs/ponytail.md`, `docs/ANTI_SLOP_CODE.md`, dan `docs/ANTISLOP-ID.md`.
2. Cek status git (`git status`) dan versi runtime (`bun --version`).
3. Pastikan `apps/web` **tidak dihapus atau dirusak** selama migrasi berlangsung; `apps/web` berfungsi sebagai referensi perilaku fitur hingga Track 3 selesai.

---

### Track 1: Backend Refactoring (`apps/server`) - Mulai di Sini

**Mengapa backend dikerjakan lebih dulu**:

- Phase 1 memperbaiki bug kritis yang langsung memengaruhi frontend baru: menambah `"PUT"` pada CORS `src/app.ts` (untuk `PUT /teams/:teamSlug/srs`), memperbaiki race condition `authMiddleware` (`.state()` global -> `macro` + `resolve`), memindahkan `.onError({ as: "global" })` ke awal, dan menutup celah IDOR.
- Kontrak HTTP (49 endpoint & bentuk JSON response) **tidak berubah**, sehingga `apps/web` lama tetap berjalan normal sambil `apps/frontend` dibangun.

| Urutan      | Fokus Pengerjaan                                                                                                                              | Dokumen Acuan Wajib                   | Verifikasi Wajib                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------- |
| **Phase 1** | `plugins/` (`error`, `auth`, `team-access`), `lib/openrouter.ts`, `app.ts`, `tsconfig.json`, `package.json`, hapus dead code                  | `server/00`, `server/01`, `server/02` | `bun run dev`, `/health`, uji 2 request paralel JWT berbeda, `404` JSON      |
| **Phase 2** | Modul inti ringan: `auth`, `inbox`, `analytics`, `triage`, `users`                                                                            | `server/03`, `server/05`              | Smoke test endpoint tiap modul + `bun run typecheck`                         |
| **Phase 3** | Modul inti besar: `teams` (jaga urutan `/invitations/*` sebelum `/:teamSlug`), `issues`, hapus `controllers/`                                 | `server/03`, `server/05`              | Cek `GET /teams` return array langsung, role guard `403`, IDOR `/issues/:id` |
| **Phase 4** | `integrations/google-docs/`, `planning`, `scheduling` (+ `engine.ts`), `requirements`, `srs`, `export` (pecah 669 baris), hapus folder legacy | `server/04`, `server/05`              | Cek `PUT /srs` CORS, AI generate via `lib/openrouter.ts`, Google Docs export |
| **Phase 5** | Sapu bersih `@ts-ignore` (target 0), `console.*` emoji, komentar slop, tambah unit test (`bun test`), cek `api/index.ts` Vercel               | `server/05`, `server/06`              | `bun run typecheck` (0 error) & `bun test` (100% pass)                       |

---

### Track 2: Frontend Migration + Mobile-First Redesign (`apps/frontend`)

**Aturan kritis Track 2**: **Eksekusi `refactoring/web/` dan `refactoring/design/` secara bersamaan (satu kali jadi).** Jangan memigrasi UI lama dari `apps/web` lalu meredesign ulang belakangan. Setiap komponen langsung dibangun dalam Svelte 5 + Tailwind v4 + `shadcn-svelte` + `@lucide/svelte` dengan pendekatan **Mobile-First (`375px` -> `768px` -> `1024px+`)** serta Light & Dark mode penuh.

| Urutan       | Fokus Pengerjaan                                                                                                                                                                                                                                                                                                         | Acuan Teknis (`web/`) | Acuan UI/UX (`design/`)               | Verifikasi Wajib                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Sprint 1** | Bersihkan template Vite, setup alias `$lib` & `@`, Tailwind v4, `shadcn-svelte init` + komponen UI dasar, `app.css` (Amerta Paper Light & Amerta Night Dark), router SPA, `lib/api/*` (tanpa token log!), `lib/state/*.svelte.ts`, `ResponsiveDialog`, `HomeShell`, `ProjectShell` (Bottom Nav mobile + Sidebar desktop) | `web/01`, `web/02`    | `design/00`, `design/01`, `design/02` | `bun run check`, `bun run build`, proxy `/api/health`, toggle Light/Dark, cek `375px` & `1280px`  |
| **Sprint 2** | Halaman publik & akun: `/` (Landing jujur tanpa klaim/stat palsu), `/auth/login`, `/auth/register`, `/join/:teamSlug`, `/home`, `/home/new-project` (3-step wizard), `/home/settings`, `/projects/inbox`                                                                                                                 | `web/03`              | `design/03`                           | Uji Register -> Login -> Buat Proyek -> Ganti Tema -> Join Invite -> Logout di `375px` & `1280px` |
| **Sprint 3** | Ruang kerja tim dasar: `Overview`, `Team Directory`, `Member Detail`, `Project Settings` (Info, Google Docs URLs, Danger Zone)                                                                                                                                                                                           | `web/04`              | `design/04` (§1, §7, §8)              | Uji role guard UI (`owner`/`pm`/`admin` vs `member`), simpan settings & invalidate `teamsState`   |
| **Sprint 4** | Workflow proyek: `Backlog`, `Triage`, `Planning` (+ Promote), `Execution` (+ Blocked), `Issues Board` (Status Tabs di mobile -> Kanban di desktop)                                                                                                                                                                       | `web/04`              | `design/04` (§2 sampai §6)            | Uji alur `Triage -> Backlog -> Planning -> Promote -> Execution -> Board` + Export Docs           |
| **Sprint 5** | Fitur berat: `Graph` (`@xyflow/svelte` `$state.raw` + Drawer mobile), `Gantt` (sticky column + PNG export), `Requirements` (FR/NFR + AI), `SRS` (JSON field editors + AI), `Analytics` (vanilla `chart.js` + `{@attach}`)                                                                                                | `web/05`              | `design/05`                           | Uji tambah dependensi di mobile, reschedule CPM, export PNG, AI generate, grafik Light & Dark     |
| **Sprint 6** | Audit kebersihan kode & komentar, cek aksesibilitas keyboard (`Tab`, `Enter`, `Escape`), audit kontras WCAG AA Light & Dark                                                                                                                                                                                              | `web/06`, `web/07`    | `design/06`                           | Lolos penuh seluruh Delivery Gate                                                                 |

---

### Track 3: Integrasi End-to-End & Cutover

1. Pindahkan dan jalankan Playwright E2E (`apps/web/e2e/auth-teams-race.spec.ts`) terhadap `apps/frontend` + `apps/server` pada viewport mobile (`375x812`) dan desktop (`1280x800`).
2. Pastikan `FRONTEND_URL` di `apps/server` dan konfigurasi deployment Vercel (`apps/frontend/vercel.json`) selaras.
3. Hanya setelah seluruh 21 halaman terverifikasi di produksi/staging, arsipkan atau hapus `apps/web` atas persetujuan user.

---

## 3. Cara Menggunakan Context7 & shadcn MCP Selama Pengerjaan

AI wajib memverifikasi API framework terbaru lewat MCP yang tersedia sebelum menulis kode non-trivial, jangan menebak dari ingatan lama:

### 3.1. Context7 MCP (`resolve-library-id` -> `query-docs`)

Gunakan ID library terverifikasi berikut untuk query cepat:

- **ElysiaJS** (Track 1): `/websites/elysiajs` dan `/elysiajs/skills` (untuk `macro`, `resolve`, `onError` scoping, `t` / `UnwrapSchema`).
- **Svelte 5** (Track 2): `/llmstxt/svelte_dev_svelte_llms_txt` (untuk `$state`, `$state.raw`, `$derived`, `$effect`, `$props`, `{@render}`, `{@attach}`, `MediaQuery` dari `svelte/reactivity`).
- **shadcn-svelte** (Track 2): `/llmstxt/shadcn-svelte_llms_txt` (untuk instalasi Vite + Tailwind v4 `@theme inline`, pola `Sidebar`, `Drawer` + `Dialog`, `Table`, `Tabs`, `Select`).
- **XYFlow Svelte** (Sprint 5): `/websites/deepwiki_xyflow_xyflow` (untuk `<SvelteFlow bind:nodes bind:edges>`, `$state.raw`, custom `nodeTypes`).

### 3.2. shadcn MCP (Track 2)

- Saat menambah komponen UI, gunakan CLI resmi `bun x shadcn-svelte@latest add <komponen>` dan rujuk pola komponen/registry shadcn (`search_items_in_registries`, `view_items_in_registries`, `get_item_examples_from_registries`).
- **Setelah setiap sprint UI selesai**, jalankan tool `get_audit_checklist` dari server MCP `shadcn` dan pastikan semua poinnya terpenuhi:
  1. Import benar (named vs default import).
  2. Seluruh dependency terpasang tanpa missing peer.
  3. Linting & TypeScript (`bun run check`) lulus 0 error.
  4. Uji langsung di browser / Playwright.

---

## 4. Aturan Kerja AI (Harus Diikuti di Setiap Sesi)

1. **Satu fase / satu sprint per siklus kerja**: Selesaikan seluruh caller, tipe, dan verifikasi untuk fase aktif sebelum menyentuh fase berikutnya (`docs/ponytail.md`).
2. **Jangan menumpuk abstraksi tidak perlu**:
   - Backend: Elysia instance di `modules/<domain>/index.ts` adalah controller (jangan buat folder `controllers/` atau DI container).
   - Frontend: Props komponen ditulis langsung di `<script lang="ts">` masing-masing `.svelte` (jangan buat folder `types/components/*Props.ts`). State lokal cukup `$state`/`$derived`; shared state cukup file `.svelte.ts` (tanpa Zustand/Redux).
3. **Komentar ringkas & tanpa spam log (`docs/ANTI_SLOP_CODE.md`)**:
   - Komentar maksimal 1 baris hanya untuk alasan (`why`), edge case, atau `// shortcut: <batas>, <kapan upgrade>`.
   - Dilarang banner `// ───`, narasi `// Step 1..N`, komentar obvious (`// Sorting`, `// Render header`), JSDoc echo, dan `console.log` emoji atau preview token JWT.
4. **Anti AI Slop UI (`docs/ANTISLOP-ID.md`)**:
   - Mobile-first (`375px`) dengan tap target minimal `44px` (`min-h-11`), nol horizontal overflow.
   - Kontras WCAG AA di Light Mode (`Amerta Paper`) dan Dark Mode (`Amerta Night`); tombol Warm Gold (`#F4D35E`/`#EBC347`) wajib berteks gelap (`#16201C`).
   - Wajib 3 state (Loading, Empty, Error) di setiap layar data API.
   - Nol tombol mati, nol link kosong, nol statistik/fitur fiktif, nol em dash (U+2014), nol patch file CSS via script eksternal.
5. **Kapan harus berhenti & bertanya ke user**:
   - Jika suatu perubahan akan mengubah kontrak HTTP endpoint / skema tabel Supabase yang dipakai fitur lain.
   - Jika diminta membuat aset brand baru (logo, ilustrasi, atau copy testimoni/statistik) yang belum ada di repo (aturan R-23 `ANTISLOP-ID.md`).
   - Jika muncul konflik peer dependency mayor (mis. `vite 8` / `typescript 6` dengan `bits-ui` atau `@xyflow/svelte`) yang membutuhkan keputusan downgrade versi minor.

---

## 5. Format Laporan Selesai per Fase/Sprint

Setiap kali menyelesaikan satu Phase (Track 1) atau satu Sprint (Track 2), AI wajib melaporkan secara ringkas:

1. Daftar file yang dibuat, diubah, dan dihapus.
2. Hasil verifikasi nyata (`bun run typecheck`, `bun test`, `bun run check`, `bun run build`, dan hasil uji browser `375px` + `1280px` pada Light & Dark mode).
3. **Dua baris penutup (aturan `docs/ponytail.md`)**: apa yang belum sempat diuji/dilewati, dan risiko utama yang perlu diketahui user sebelum lanjut ke fase berikutnya.
