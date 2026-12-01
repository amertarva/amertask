# 07. Roadmap Migrasi Bertahap & Strategi Cutover

Migrasi `apps/web` (Next.js) ke `apps/frontend` (Vite 8 + Svelte 5 SPA) dilakukan dalam **6 fase berurutan**. Selama migrasi berlangsung, `apps/web` tetap utuh sebagai referensi hidup sampai seluruh 21 halaman di `apps/frontend` terverifikasi penuh.

---

## Phase 1: Fondasi `apps/frontend`, Routing, API Client, dan Shared State

**Ruang lingkup**:
1. Bersihkan file scaffold bawaan Vite (`src/lib/Counter.svelte`, `src/assets/{hero.png,svelte.svg,vite.svg}`).
2. Pasang dependency produksi & dev sesuai `02-setup-routing-api-state.md` (`tailwindcss`, `@tailwindcss/vite`, `@lucide/svelte`, `@xyflow/svelte`, `chart.js`, `clsx`, `tailwind-merge`, `date-fns`, `html-to-image`, `sweetalert2`).
3. Konfigurasi `vite.config.ts` (alias `@`, Tailwind v4, proxy `/api` ke `apps/server`), `tsconfig.app.json`, `vercel.json`, `index.html`, dan pindahkan tema `globals.css` -> `src/app.css`.
4. Salin aset aktif dari `apps/web/public/` ke `apps/frontend/public/` (kecuali SVG boilerplate Next.js).
5. Bangun `src/lib/router/{router.svelte.ts, Link.svelte}`.
6. Pindahkan & konsolidasikan 13 file `src/lib/api/*` (hapus token preview log di `http.ts`), 5 file `src/lib/types/*`, dan `src/lib/utils/{cn,constants,progress}.ts`.
7. Bangun 4 shared runes state: `auth.svelte.ts`, `theme.svelte.ts`, `teams.svelte.ts`, `inbox.svelte.ts`.

**Verifikasi Phase 1**:
- [ ] `bun run check` dan `bun run build` lulus di `apps/frontend`.
- [ ] Proxy `/api/health` melalui Vite dev server (`localhost:3001/api/health`) berhasil meneruskan ke `apps/server` (`localhost:3000/health`).

---

## Phase 2: UI Primitives, Layout Shell, Auth, dan Halaman Publik

**Ruang lingkup**:
1. Migrasi seluruh 16 komponen `src/lib/components/ui/*` (termasuk `Modal.svelte` dengan `Escape`, `Calendar.svelte`, `ExportToDocsButton.svelte`, `GoogleDocsUrlModal.svelte`).
2. Bangun `src/lib/components/layout/*` (`AuthGate`, `HomeShell`, `ProjectShell`, `Navbar`, `Sidebar`, `OnboardingSidebar`, `ThemeToggle`, ornamen tema).
3. Migrasi `features/auth/` (`/auth/login`, `/auth/register`) dan `features/join/` (`/join/:teamSlug`).
4. Migrasi `features/landing/` (`/`).

**Verifikasi Phase 2**:
- [ ] Alur Register -> Login -> reload halaman -> tetap authenticated -> Logout bekerja penuh melawan `apps/server`.
- [ ] Route guard `AuthGate` mengalihkan user belum login dari `/home` ke `/auth/login`.
- [ ] Landing page `/` bebas overflow mobile, semua link navigasi berfungsi, dan tanpa `framer-motion`/`motion`.

---

## Phase 3: Onboarding, Inbox, Overview, Team, dan Settings

**Ruang lingkup**:
1. Migrasi `features/onboarding/` (`/home`, `/home/new-project` wizard terpecah per step, `/home/settings`).
2. Migrasi `features/inbox/` (`/projects/inbox`).
3. Migrasi `features/overview/` (`/projects/:teamSlug`).
4. Migrasi `features/team/` (`/projects/:teamSlug/team`, `/projects/:teamSlug/team/:userId`, `InviteMemberModal`).
5. Migrasi `features/settings/` (`/projects/:teamSlug/settings`).

**Verifikasi Phase 3**:
- [ ] Membuat proyek baru di `/home/new-project` langsung muncul di `OnboardingHome` dan `Sidebar` tanpa hard reload.
- [ ] Alur undangan tim (`POST /invite` -> buka `/join/:teamSlug?token=...` -> `accept`) berfungsi penuh.
- [ ] Update settings proyek dan ganti tema visual (`default`, `school`, `work`) tersimpan setelah reload.

---

## Phase 4: Workflow Inti Proyek (`backlog`, `triage`, `planning`, `execution`, `issues`)

**Ruang lingkup**:
1. Buat `features/issues/issues.svelte.ts` sebagai shared state helper issue.
2. Migrasi `features/backlog/` (satukan header, tabs, table, modal).
3. Migrasi `features/triage/`.
4. Migrasi `features/planning/` (satukan header, goal, progress bar, table, modal, promote confirm modal).
5. Migrasi `features/execution/` (satukan header, table, modal, blocked modal, status badge).
6. Migrasi `features/issues/` (board + task card).

**Verifikasi Phase 4**:
- [ ] Alur penuh end-to-end berjalan: buat issue di Backlog/Triage -> Accept di Triage -> buat Planning -> Promote ke Execution -> ubah status di Issues Board.
- [ ] Export Google Docs dari Backlog, Planning, dan Execution berjalan lewat `ExportToDocsButton` + `GoogleDocsUrlModal`.

---

## Phase 5: Fitur Kompleks (`graph`, `analytics`, `requirements`, `srs`)

**Ruang lingkup**:
1. Migrasi `features/graph/`:
   - `TaskDependencyGraph.svelte` + `TaskGraphNode.svelte` + `graph-layout.ts` menggunakan `@xyflow/svelte` (`$state.raw`, `bind:nodes`, `bind:edges`).
   - `GanttView.svelte` + `CustomGanttChart.svelte` + `GanttTooltip.svelte` + `gantt-geometry.ts` + export PNG via `html-to-image`.
2. Migrasi `features/analytics/` menggunakan vanilla `chart.js` + `{@attach}` (`ChartCanvas.svelte`).
3. Migrasi `features/requirements/` (FR/NFR CRUD, AI generate modal, Google Docs sync).
4. Migrasi `features/srs/` (editor section + `SrsJsonFieldEditor.svelte`, AI generate per section, `PUT /srs`, Google Docs sync).

**Verifikasi Phase 5**:
- [ ] Tambah/hapus dependency dan auto-reschedule di Graph mengubah jadwal Gantt secara akurat.
- [ ] Grafik Analytics tampil dan memperbarui data saat rentang tanggal berubah tanpa memory leak (`chart.destroy()` pada unmount).
- [ ] Generate AI pada Requirements & SRS, simpan SRS (`PUT`), dan salin ke Google Docs berfungsi normal.

---

## Phase 6: Final Polish, E2E Test, dan Cutover

**Ruang lingkup**:
1. Jalankan audit Delivery Gate dari `06-comment-hygiene-and-cleanup.md` pada seluruh file di `apps/frontend/src`.
2. Pindahkan dan jalankan test Playwright E2E (`apps/web/e2e/auth-teams-race.spec.ts`) terhadap `apps/frontend` (port 3001), plus tambahkan smoke test untuk alur login -> dashboard -> ganti halaman.
3. Perbarui konfigurasi monorepo / deployment Vercel agar menunjuk ke `apps/frontend` dan pastikan `FRONTEND_URL` di `apps/server` sesuai domain produksi baru.
4. Setelah produksi stabil di `apps/frontend`, arsipkan atau hapus `apps/web`.

### Final Definition of Done
- [ ] Seluruh 21 route berjalan penuh di `apps/frontend` dengan paritas fitur terhadap `apps/web`.
- [ ] `bun run check` (`svelte-check` + `tsc`) lulus 0 error dan `bun run build` berhasil tanpa warning bundler kritis.
- [ ] 0 file Next.js proxy tersisa, 0 dead dependency (`frappe-gantt`, `@dnd-kit`, `framer-motion`, `motion`, `zustand`), dan 0 token log di console.
- [ ] Seluruh file lolos Delivery Gate komentar (`ANTI_SLOP_CODE.md`) dan UI (`ANTISLOP-ID.md`).
