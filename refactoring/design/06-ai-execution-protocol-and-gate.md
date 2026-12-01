# 06. Protokol Eksekusi AI & Delivery Gate

Dokumen ini adalah panduan operasional langsung untuk AI coding agent saat mengeksekusi migrasi dan redesign di `apps/frontend`. Ikuti urutan sprint dan seluruh Delivery Gate di bawah ini tanpa melewati satu pun tahap verifikasi.

---

## 1. Cara AI Membaca Dokumentasi Sebelum Mulai Menulis Kode

Sebelum menyentuh file di `apps/frontend`, AI wajib membaca referensi dalam urutan berikut:
1. **Aturan kualitas wajib**: `docs/ANTISLOP-ID.md`, `docs/ANTI_SLOP_CODE.md`, dan `docs/ponytail.md`.
2. **Arsitektur teknis Svelte 5**: `refactoring/web/01-folder-architecture.md` dan `refactoring/web/02-setup-routing-api-state.md`.
3. **Spesifikasi desain mobile-first**: seluruh dokumen relevan di `refactoring/design/00` sampai `05`.
4. **Referensi perilaku fitur eksisting**: baca komponen terkait di `apps/web/src/` untuk memverifikasi field API dan edge case yang tidak boleh hilang, lalu tulis ulang bersih di `apps/frontend/src/` (jangan copy-paste kode React atau komentar slop mentah).

---

## 2. Scope Guardrails (Batas Pengerjaan AI)

### WAJIB Dilakukan
- Bangun seluruh tampilan **mobile-first** (kelas dasar untuk viewport `375px`, skala naik dengan `sm:`, `md:`, `lg:`, `xl:`).
- Gunakan komponen resmi **`shadcn-svelte`** (`$lib/components/ui/*`) dan ikon **`@lucide/svelte`** (`strokeWidth={1.75}`).
- Pastikan **Light Mode (`Amerta Paper`)** dan **Dark Mode (`Amerta Night`)** keduanya bekerja bersih di setiap halaman yang dibuat (R-21 & R-34).
- Pertahankan seluruh 49 kontrak endpoint `apps/server` dan 21 path URL aplikasi tanpa perubahan.
- Sediakan 3 state nyata (**Loading**, **Empty**, **Error**) di setiap halaman berbasis data API (R-27).
- Tulis komentar hanya jika ada alasan (`why`) yang tidak terlihat di kode, maksimal 1 baris (aturan `ponytail.md` & `ANTI_SLOP_CODE.md`).

### DILARANG Dilakukan
- **Jangan mengubah `apps/server`** atau `apps/web` saat mengerjakan sprint UI `apps/frontend` (kecuali ada permintaan eksplisit terpisah).
- **Jangan memodifikasi CSS/source via script eksternal** (`str.replace` Python/Node patch script, aturan R-33). Edit langsung file `.css` dan `.svelte`.
- **Jangan mengirim tombol atau link mati** tanpa perilaku nyata (R-24 & R-26).
- **Jangan mengarang statistik, testimonial, atau fitur palsu** yang tidak didukung backend (R-17, R-18, R-36).
- **Jangan memasang kembali library mati/React**: `framer-motion`, `motion`, `zustand`, `frappe-gantt`, `@dnd-kit/*`, `react-chartjs-2`.
- **Jangan menggunakan karakter em dash (U+2014)** pada copywriting UI maupun komentar (R-02).
- **Jangan mencetak token JWT** atau debug spam ke `console.log`.

---

## 3. Urutan Sprint Pengerjaan untuk AI

Kerjakan satu sprint sampai tuntas dan lolos verifikasi sebelum pindah ke sprint berikutnya:

### Sprint 1: Design System & Shell Mobile-First
- **Scope**:
  - Setup alias `$lib` & `@`, Tailwind v4, `shadcn-svelte init`, dan tambahkan komponen dasar (`button`, `input`, `textarea`, `label`, `badge`, `avatar`, `card`, `separator`, `skeleton`, `dialog`, `drawer`, `sheet`, `dropdown-menu`, `select`, `tabs`, `tooltip`, `table`, `popover`, `sidebar`, `alert`, `progress`).
  - Implementasikan `src/app.css` (Light + Dark `@theme inline` dari `01-design-system-and-tokens.md`).
  - Bangun `ResponsiveDialog.svelte`, `PageHeader.svelte`, `ThemeToggle.svelte`, `HomeShell.svelte`, dan `ProjectShell.svelte` (Bottom Nav mobile + Sidebar desktop).
- **Exit criteria**: `bun run check` lulus; toggle Light/Dark bekerja langsung; resize `375px <-> 1280px` memindahkan navigasi dari Bottom Nav ke Sidebar tanpa overflow horizontal.

### Sprint 2: Halaman Publik, Auth, Join, Onboarding, Settings, Inbox
- **Scope**: Semua halaman pada `03-flows-public-auth-onboarding.md`.
- **Exit criteria**: Alur register -> login -> buat proyek 3 langkah -> ganti tema -> undangan `/join/:teamSlug?token=...` -> logout berjalan mulus di `375px` dan `1280px`.

### Sprint 3: Overview, Team, Member Detail, Project Settings
- **Scope**: Bagian 1, 7, dan 8 dari `04-flows-project-workflow.md`.
- **Exit criteria**: Role guard (`owner`/`pm`/`admin` vs `member`), undang/keluarkan anggota, dan simpan pengaturan Google Docs berjalan normal.

### Sprint 4: Backlog, Triage, Planning, Execution, Issues Board
- **Scope**: Bagian 2, 3, 4, 5, dan 6 dari `04-flows-project-workflow.md`.
- **Exit criteria**: Mobile menampilkan Card List / Status Tab Switcher, desktop menampilkan Table / Kanban Board; seluruh modal memakai `ResponsiveDialog`; alur `Triage -> Backlog -> Planning -> Promote -> Execution -> Export Docs` teruji.

### Sprint 5: Graph, Gantt, Requirements, SRS, Analytics
- **Scope**: Seluruh modul pada `05-flows-graph-gantt-docs-analytics.md`.
- **Exit criteria**: `@xyflow/svelte` (`$state.raw`, `bind:nodes`, `bind:edges`) + tambah dependensi via Drawer mobile berfungsi; Gantt export PNG bekerja; AI Generate Requirements & SRS + simpan `PUT /srs` berfungsi; grafik `chart.js` (`{@attach}`) kontras di Light & Dark mode.

### Sprint 6: Audit Akhir, Responsivitas, dan E2E
- **Scope**: Jalankan seluruh Delivery Gate di bawah ini dan uji E2E Playwright pada viewport mobile (`375x812`) serta desktop (`1280x800`).

---

## 4. Delivery Gate Gabungan (Wajib Lulus Sebelum Menyerahkan Sprint)

### A. Teknis & `shadcn` Component Audit Checklist
- [ ] Seluruh import komponen `shadcn-svelte` dan `@lucide/svelte` benar (named vs default import).
- [ ] Seluruh dependency terpasang di `apps/frontend/package.json` tanpa peer error atau package mati.
- [ ] `bun run check` (`svelte-check` + `tsc`) lulus **0 error**.
- [ ] `bun run build` berhasil tanpa error bundling.
- [ ] Console browser bersih dari runtime error dan bebas log token/debug.

### B. Craftsmanship & Anti AI Slop (`docs/ANTISLOP-ID.md`)
- [ ] **C-1 (Intentionalitas)**: Tidak ada warna, radius, animasi, atau layout yang dipakai hanya karena default AI.
- [ ] **C-2 / R-24 / R-26**: Seluruh tombol, tab, modal, dropdown, dan link navigasi benar-benar berfungsi.
- [ ] **C-3 / R-05**: Setiap section hadir karena kebutuhan alur Amertask, bukan template generik.
- [ ] **C-4 / R-03 / R-27 / R-32 / R-34**: Semua layar lolos di state Loading/Empty/Error, kedua mode tema (Light & Dark), viewport `375px` tanpa horizontal overflow, dan navigasi keyboard (`Tab`, `Enter`, `Escape`).
- [ ] **C-5 / R-17 / R-36**: Nol statistik palsu, nol klaim fitur fiktif.
- [ ] **R-02 & R-25**: Nol em dash (U+2014) dan seluruh teks memenuhi rasio kontras minimum WCAG AA (termasuk teks gelap di atas tombol Warm Gold `#F4D35E`/`#EBC347`).

### C. Kebersihan Komentar & Kode (`docs/ANTI_SLOP_CODE.md` & `docs/ponytail.md`)
- [ ] Tidak ada banner komentar dekoratif (`// ───`, `// ====`), narasi `Step 1..N`, atau komentar obvious yang mengulang nama fungsi/markup.
- [ ] Props komponen ditulis langsung di `<script lang="ts">` masing-masing `.svelte` (tidak membuat folder file `*Props.ts` terpisah).
- [ ] Setiap komentar yang tersisa ringkas 1 baris dan menjelaskan alasan (`why`) atau batasan nyata.
