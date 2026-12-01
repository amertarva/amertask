# 00. Audit Overview & Ruang Lingkup Migrasi Next.js ke Svelte 5

Dokumen ini merangkum audit menyeluruh terhadap `apps/web` (Next.js 16 + React 19) sebagai dasar refactoring kode, perapihan folder, pembersihan komentar, dan migrasi ke `apps/frontend` (Vite 8 + Svelte 5.59 SPA). Seluruh keputusan mengacu pada `docs/ponytail.md`, `docs/ANTI_SLOP_CODE.md`, `docs/ANTISLOP-ID.md`, serta dokumentasi resmi Svelte 5 dari Context7 (`/llmstxt/svelte_dev_svelte_llms_txt`).

---

## 1. Ringkasan Kondisi Saat Ini

### Kondisi Sumber (`apps/web`)
| Metrik | Jumlah Saat Ini | Catatan |
| --- | ---: | --- |
| Total file di `apps/web/src` | 280 file | Total 24.062 baris kode |
| Next.js API proxy routes (`src/app/api/`) | 41 file + 1 `README.md` (363 baris) | 100% pass-through proxy ke `apps/server`; seluruhnya dihapus di Svelte SPA |
| Halaman & layout (`src/app/` non-API) | 25 file | 21 route halaman + 3 layout + `globals.css` |
| Komponen (`src/components/`) | 103 file (18.124 baris) | Tersebar di 12 subfolder yang tumpang tindih |
| Tipe (`src/types/`) | 69 file (936 baris) | Rata-rata 13 baris/file; 50+ file adalah `*Props.ts` terpisah |
| Custom hooks (`src/hooks/`) | 8 file (1.069 baris) | `useTeams.ts` saja 579 baris |
| Panggilan `console.log/warn/error` | 173 titik | Banyak berisi emoji dan kebocoran `tokenPreview` di `http.ts` |
| File kosong / aset salah tempat | 2 file | `components/home/Benefit.tsx` (0 byte) dan `components/dashboard/team/join/image.png` |

### Kondisi Target (`apps/frontend`)
- Sudah ter-scaffold dengan **Vite 8.4**, **Svelte 5.59.1**, `@sveltejs/vite-plugin-svelte`, `svelte-check`, dan TypeScript.
- Belum terpasang: Tailwind CSS v4 (`@tailwindcss/vite`), router SPA, `@lucide/svelte`, `@xyflow/svelte`, `chart.js`, `date-fns`, `clsx`, `tailwind-merge`, `html-to-image`.

---

## 2. Daftar 8 Dokumen Refactoring & Migrasi

Dokumentasi dipecah menjadi 8 bagian di `refactoring/web/`:

1. `00-audit-overview.md` (dokumen ini): Metrik audit, daftar dependency mati/pengganti, masalah struktural, dan prinsip migrasi.
2. `01-folder-architecture.md`: Blueprint struktur folder Feature-Based di `apps/frontend`, peta migrasi 21 route, konsolidasi 69 file `types/`, dan daftar penghapusan.
3. `02-setup-routing-api-state.md`: Konfigurasi Vite 8 + Tailwind v4 + proxy backend, desain router SPA ringan, perapihan `lib/api/`, dan migrasi React Context/Zustand/Hooks ke Svelte 5 runes (`.svelte.ts`).
4. `03-ui-layout-and-public-pages.md`: Migrasi `ui/`, `layout/`, `themes/`, `landing/`, `auth/`, `onboarding/`, `join/`, dan `inbox/` ke Svelte 5 (`$props`, `{@render}`, `svelte/transition`).
5. `04-dashboard-workflow-features.md`: Migrasi & pemecahan komponen monolitik pada `overview`, `backlog`, `triage`, `planning`, `execution`, `issues`, `team`, dan `settings`.
6. `05-graph-gantt-srs-analytics.md`: Migrasi fitur berat & library pihak ketiga (`@xyflow/svelte`, `CustomGanttChart`, vanilla `chart.js` + `{@attach}`, `requirements`, `srs`, Google Docs export).
7. `06-comment-hygiene-and-cleanup.md`: Standar komentar ringkas (`ANTI_SLOP_CODE.md` + `ponytail.md`), penghapusan 173 `console.*`, `svelte-check`, dan Delivery Gate.
8. `07-migration-roadmap.md`: Urutan eksekusi migrasi bertahap (Phase 1 sampai Phase 6), cutover dari `apps/web`, dan verifikasi Playwright E2E.

---

## 3. Pemetaan Dependency: React/Next.js ke Svelte 5

Audit import langsung di `apps/web/src` menemukan beberapa dependency **0 import (mati)** dan duplikat:

| Package di `apps/web` | Import Aktual | Keputusan di `apps/frontend` |
| --- | ---: | --- |
| `next`, `react`, `react-dom` | Inti | Diganti `vite` + `svelte` 5 |
| `frappe-gantt` | **0** | **Hapus** (sudah diganti `CustomGanttChart`) |
| `@dnd-kit/core`, `sortable`, `utilities` | **0** | **Hapus** (tidak pernah dipakai) |
| `framer-motion` + `motion` | 5 + 13 | **Hapus keduanya**; ganti built-in `svelte/transition` (`fade`, `fly`, `slide`, `scale`) & CSS transition |
| `zustand` | 2 | **Hapus**; ganti Svelte 5 `$state` rune di `src/lib/state/theme.svelte.ts` |
| `react-chartjs-2` | 2 | **Hapus**; pakai `chart.js` langsung dengan Svelte 5 `{@attach}` |
| `@xyflow/react` | 1 | Ganti `@xyflow/svelte` |
| `lucide-react` | 77 | Ganti `@lucide/svelte` |
| `tailwindcss` v4 + `@tailwindcss/postcss` | Global | Pakai `tailwindcss` v4 + `@tailwindcss/vite` |
| `chart.js`, `date-fns`, `clsx`, `tailwind-merge`, `html-to-image` | 1 sampai 11 | **Pertahankan** (vanilla JS, jalan langsung di Svelte 5) |
| `sweetalert2` | 3 | Pertahankan sementara, atau ganti dengan komponen `Modal` internal bila ingin mengurangi bundle |

---

## 4. Temuan Kritis yang Wajib Diperbaiki Saat Migrasi

1. **Kebocoran preview JWT di console browser**: `src/lib/core/http.ts` baris 112 sampai 117 menjalankan `console.log("🌐 API Request:", { tokenPreview: ... })` di setiap request HTTP. Wajib dihapus total.
2. **41 file proxy Next.js tidak diperlukan**: Token JWT disimpan di `localStorage` (`amertask_access_token`, `amertask_refresh_token`), bukan httpOnly cookie. Semua file di `src/app/api/**` hanya meneruskan header `Authorization`. Di `apps/frontend`, cukup konfigurasi `server.proxy` di `vite.config.ts` (dev) dan `VITE_API_URL` / rewrite Vercel (prod).
3. **Fragmentasi folder & file komponen**:
   - Header (`BacklogHeader`, `ExecutionHeader`, `PlanningHeader`), tabel (`BacklogTable`, `ExecutionTable`, `PlanningTable`), tab (`BacklogTabs`), dan modal (`BacklogModal`, `PlanningModal`, `ExecutionModal`, `PromoteConfirmModal`) terpisah dari folder fitur asalnya, padahal `RequirementsHeader`, `SrsHeader`, `AiGenerateModal`, dan `InviteMemberModal` berada di dalam folder fitur masing-masing.
   - Dua folder settings terpisah: `components/settings/` (user/system settings) dan `components/dashboard/settings/` (project settings).
4. **Komponen & hook terlalu gemuk**: 14 file melebihi 350 baris (terbesar `TaskDependencyGraph.tsx` 672 baris, `GanttView.tsx` 595 baris, `useTeams.ts` 579 baris, `NewProjectWizard.tsx` 555 baris, `MobileDashboardPreview.tsx` 551 baris). Wajib dipecah berdasarkan tanggung jawab nyata saat dipindah ke Svelte 5.
5. **Komentar slop & boilerplate**: Banyak decorative separator (`// ─── ... ───`), komentar yang mengulang nama fungsi, dan 69 file tipe mikro untuk props komponen.

---

## 5. Prinsip Migrasi

1. **Paritas Fungsional & Kontrak API**: `apps/frontend` berbicara ke 49 endpoint `apps/server` yang sama persis. Tidak ada perubahan backend yang diperlukan agar migrasi frontend berjalan.
2. **Svelte 5 Runes Idiomatic (Context7)**: Gunakan `$state`, `$derived`, `$effect`, `$props`, `{@render}` snippets, dan `{@attach}` untuk integrasi DOM/Canvas. Jangan meniru pola React (`useCallback`, `useMemo`, Context Provider berlapis, atau `useEffect` untuk derived state).
3. **Pragmatis (`docs/ponytail.md`)**: Penghapusan lebih baik daripada penambahan. Tidak memasang library state/animasi baru jika fitur bawaan Svelte 5 sudah mencukupi.
4. **Kualitas Visual & Komentar (`docs/ANTISLOP-ID.md` & `docs/ANTI_SLOP_CODE.md`)**: Pertahankan identitas tema Amerta (`globals.css`), pastikan setiap halaman punya state loading/empty/error + aksesibilitas keyboard, dan tulis komentar satu baris hanya untuk menjelaskan alasan (`why`).
