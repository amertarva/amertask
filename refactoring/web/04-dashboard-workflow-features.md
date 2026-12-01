# 04. Migrasi Fitur Workflow Proyek (Dashboard Inti)

Dokumen ini memandu migrasi 8 fitur kerja inti di bawah `/projects/:teamSlug/*` (`overview`, `backlog`, `triage`, `planning`, `execution`, `issues`, `team`, `settings`) sekaligus menyatukan kembali file `header/`, `tables/`, `tabs/`, dan `modals/` yang sebelumnya tercecer.

---

## 1. Prinsip Colocation Fitur

Di `apps/web`, satu fitur proyek (misalnya `planning`) tersebar di 5 folder berbeda (`app/projects/[teamSlug]/planning`, `components/dashboard/planning`, `components/header`, `components/tables`, `components/modals`, dan `types/components`).
Di `apps/frontend`, **semua file yang hanya dipakai oleh satu fitur wajib berada di satu folder `src/features/<fitur>/`**. File hanya dipindahkan ke `src/lib/components/` jika benar-benar dipakai oleh 2 atau lebih fitur berbeda.

---

## 2. `src/features/overview/` (`/projects/:teamSlug`)

### Sumber Lama
- `app/projects/[teamSlug]/page.tsx`
- `components/dashboard/overview/{TeamOverviewDashboard.tsx (356), StatCard.tsx (40), ActivityItem.tsx (32)}`

### Target & Perbaikan
- `OverviewPage.svelte`, `StatCard.svelte`, `ActivityItem.svelte`.
- Muat detail tim via `teamsState.getTeamBySlug(teamSlug)` dan aktivitas terbaru via `usersApi.getActivity()`.
- Pertahankan tampilan 3 state (loading skeleton, empty state, error state).

---

## 3. `src/features/backlog/` (`/projects/:teamSlug/backlog`)

### Sumber Lama (Tersebar di 5 Folder)
- `components/dashboard/backlog/BacklogContainer.tsx` (364 baris)
- `components/header/BacklogHeader.tsx` (66 baris)
- `components/tabs/BacklogTabs.tsx` (30 baris)
- `components/tables/BacklogTable.tsx` (190 baris)
- `components/modals/BacklogModal.tsx` (351 baris)

### Target (`src/features/backlog/`)
- `BacklogPage.svelte`: Orkestrasi data issue backlog (menggunakan helper `issues.svelte.ts`), filter pencarian/prioritas, dan state buka-tutup modal.
- `BacklogHeader.svelte`, `BacklogTabs.svelte`, `BacklogTable.svelte`, `BacklogModal.svelte`.
- Gunakan `ExportToDocsButton.svelte` & `GoogleDocsUrlModal.svelte` dari `src/lib/components/ui/`.
- Pada `BacklogModal.svelte` (351 baris), pisahkan validasi payload form ke fungsi lokal murni agar template modal tetap rapi.

---

## 4. `src/features/triage/` (`/projects/:teamSlug/triage`)

### Sumber Lama
- `components/dashboard/triage/TriageView.tsx` (289 baris)
- `hooks/useTriage.ts` (107 baris)

### Target (`src/features/triage/`)
- `triage.svelte.ts`: State reaktif daftar issue untriaged + aksi `accept(id, payload)` dan `decline(id, reason)`.
- `TriagePage.svelte`: Tampilkan daftar triage, form terima/tolak, dan sinkronisasi penghapusan item secara optimistik atau refetch ringan.

---

## 5. `src/features/planning/` (`/projects/:teamSlug/planning`)

### Sumber Lama (Tersebar di 5 Folder, Total ~1.750 Baris)
- `components/dashboard/planning/{PlanningContainer.tsx (423), PlanningGoal.tsx (52), PlanningProgressBar.tsx (183)}`
- `components/header/PlanningHeader.tsx` (61 baris)
- `components/tables/PlanningTable.tsx` (287 baris)
- `components/modals/PlanningModal.tsx` (436 baris)
- `components/modals/PromoteConfirmModal.tsx` (378 baris)
- `hooks/usePlanningProgress.ts` (29 baris)

### Target (`src/features/planning/`)
- `PlanningPage.svelte`: Memanggil `planningApi` (`src/lib/api/planning.api.ts`, gabungan `planning` + `standalone-planning`).
- Hitung progress langsung dengan `$derived` memanggil `src/lib/utils/progress.ts` (tidak perlu file `usePlanningProgress.ts` terpisah).
- `PlanningHeader.svelte`, `PlanningGoal.svelte`, `PlanningProgressBar.svelte`, `PlanningTable.svelte`.
- `PlanningModal.svelte` (436 baris): Rapikan menjadi form terkontrol dengan Svelte `bind:value` (mengurangi boilerplate `onChange` handler React secara signifikan).
- `PromoteConfirmModal.svelte` (378 baris): Pertahankan alur validasi prasyarat sebelum mempromosikan planning ke execution (`/plannings/:planningId/promote`), tapi bersihkan duplikasi markup warning card.

---

## 6. `src/features/execution/` (`/projects/:teamSlug/execution`)

### Sumber Lama (Tersebar di 4 Folder)
- `components/dashboard/execution/{ExecutionContainer.tsx (423), StatusBadge.tsx (32)}`
- `components/header/ExecutionHeader.tsx` (46 baris)
- `components/tables/ExecutionTable.tsx` (272 baris)
- `components/modals/{ExecutionModal.tsx (228), ExecutionBlockedModal.tsx (127)}`

### Target (`src/features/execution/`)
- `ExecutionPage.svelte`, `ExecutionHeader.svelte`, `ExecutionTable.svelte`, `ExecutionModal.svelte`, `ExecutionBlockedModal.svelte`, `StatusBadge.svelte`.
- Sederhanakan logika filtering status execution (`todo`, `in_progress`, `in_review`, `bug`, `done`, `cancelled`) dengan `$derived` agar tidak perlu `useMemo` + dependency array manual.

---

## 7. `src/features/issues/` (`/projects/:teamSlug/issues`)

### Sumber Lama
- `components/dashboard/issues/{IssuesBoard.tsx (331), TaskCard.tsx (45)}`
- `hooks/useIssues.ts` (162 baris)

### Target (`src/features/issues/`)
- `issues.svelte.ts`: Helper reaktif shared untuk `list`, `create`, `update`, `remove` issue per `teamSlug` (juga dipakai `backlog` dan `execution`).
- `IssuesPage.svelte` & `TaskCard.svelte`.
- Catatan penting: Audit membuktikan `@dnd-kit/*` **tidak pernah dipakai** di `IssuesBoard.tsx`. Jangan pasang library DnD baru jika board saat ini cukup menggunakan perubahan status lewat menu/aksi kartu atau native HTML5 drag-and-drop.
- Hapus helper warna label/priority yang terduplikasi di `IssuesBoard.tsx`; tarik mapping warna dari `src/lib/utils/constants.ts`.

---

## 8. `src/features/team/` (`/projects/:teamSlug/team` & `/team/:userId`)

### Sumber Lama
- `components/dashboard/team/{TeamDirectory.tsx (226), MemberCard.tsx (170)}`
- `components/dashboard/team/join/InviteMemberModal.tsx` (303 baris)
- `app/projects/[teamSlug]/team/[userId]/page.tsx` (**336 baris** logika penuh di file route!)

### Target (`src/features/team/`)
- `TeamDirectoryPage.svelte`, `MemberCard.svelte`, `InviteMemberModal.svelte`.
- `MemberDetailPage.svelte`: Pindahkan seluruh isi 336 baris dari `team/[userId]/page.tsx` ke sini. Pecah bagian daftar tugas anggota dan aksi keluar/hapus anggota agar lebih mudah dibaca.
- Pastikan role guard di UI (`owner`, `admin`, `pm` untuk mengundang/mengeluarkan member) konsisten dengan aturan backend `apps/server`.

---

## 9. `src/features/settings/` (`/projects/:teamSlug/settings`)

### Sumber Lama
- `app/projects/[teamSlug]/settings/page.tsx` (**240 baris** di file route!)
- `components/dashboard/settings/` (9 file: `ProjectInfoSection.tsx` 144, `ProjectIntegrationsSection.tsx` 296, `ProjectAccessSection.tsx` 25, `ProjectSettingsSidebar.tsx` 70, `ProjectSettingsTabButton.tsx` 67, `ProjectSettingsAlerts.tsx` 37, `ProjectSettingsSaveButton.tsx` 25, `index.ts`, `types.ts`).

### Target (`src/features/settings/`)
- `ProjectSettingsPage.svelte`: Menggantikan `page.tsx` 240 baris + manajemen tab aktif (`info`, `integrations`, `access`) dengan `$state`.
- `ProjectInfoSection.svelte`, `ProjectIntegrationsSection.svelte`, `ProjectAccessSection.svelte`, `ProjectSettingsSidebar.svelte`, `ProjectSettingsAlerts.svelte`.
- **Sederhanakan micro-components**: `ProjectSettingsTabButton` (67 baris) dan `ProjectSettingsSaveButton` (25 baris) tidak perlu file terpisah jika cukup memakai `Button.svelte` dan loop `{#each}` di `ProjectSettingsSidebar.svelte` / `ProjectSettingsPage.svelte` (`docs/ponytail.md`).
- Setelah menyimpan perubahan settings (`PATCH /teams/:teamSlug/settings`) atau menghapus tim (`DELETE /teams/:teamSlug`), panggil `teamsState.invalidate()` agar Sidebar dan Overview langsung sinkron.
