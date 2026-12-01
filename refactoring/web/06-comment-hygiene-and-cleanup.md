# 06. Standar Komentar Ringkas, Pembersihan Log, dan Delivery Gate

Dokumen ini menjadi pedoman kualitas kode untuk seluruh file baru di `apps/frontend`, mengacu pada `docs/ANTI_SLOP_CODE.md`, `docs/ANTISLOP-ID.md`, dan `docs/ponytail.md`.

---

## 1. Aturan Komentar Ringkas (`ANTI_SLOP_CODE.md` + `ponytail.md`)

Prinsip inti: **tulis komentar maksimal satu baris hanya untuk menjelaskan alasan (`why`) atau batasan yang tidak terlihat dari kode.** Jangan salin komentar lama dari `apps/web` secara mentah saat memigrasi komponen ke `.svelte`.

### Pola Komentar Slop yang Ditemukan di `apps/web` (Wajib Dihapus)

| Kategori Slop | Contoh Aktual di `apps/web` | Tindakan di `apps/frontend` |
| --- | --- | --- |
| Decorative separators | `// ─── Konstanta ──────────`, `// ─── Komponen utama ────────`, `// ── Hitung progress bar ──` (`GanttTooltip.tsx`, `GanttView.tsx`, `TaskDependencyGraph.tsx`, `SrsDashboard.tsx`, `SrsSection.tsx`) | Hapus total. Pisahkan fungsi atau sub-komponen bila file terlalu panjang. |
| Restating the obvious | `// Helper function to get color based on role`, `// Helper to get priority color`, `// Helper status icon`, `// Select all / clear`, `// Load data dari backend` (`MemberCard.tsx`, `IssuesBoard.tsx`, `TaskDependencyGraph.tsx`, `GanttView.tsx`, `SrsDashboard.tsx`) | Hapus. Nama fungsi seperti `getRoleColor` dan `loadSrsData` sudah cukup jelas. |
| Komentar JSX berulang | `{/* Header */}`, `{/* Main Content */}`, `{/* Footer */}`, `{/* Loading state */}` | Hapus seluruh komentar HTML `<!-- ... -->` yang hanya memberi label bagian template yang sudah jelas. |
| Komentar `eslint-disable` | `/* eslint-disable react-hooks/set-state-in-effect */` (`useTeams.ts`) | Hilang otomatis saat migrasi ke Svelte 5 runes. |
| Komentar file tipe mikro | Header komentar pada 50+ file `types/components/*Props.ts` | Hilang karena props ditulis langsung di `<script lang="ts">`. |

### Komentar yang Boleh & Perlu Dipertahankan (Ringkas 1 Baris)
- Single-flight token refresh di `src/lib/api/http.ts`:
  `// Deduplicate concurrent 401 refresh calls into one in-flight request.`
- Penggunaan `$state.raw` di `TaskDependencyGraph.svelte`:
  `// Use $state.raw so SvelteFlow node/edge arrays avoid deep proxy overhead.`
- Aturan urutan matcher router di `src/lib/router/router.svelte.ts`:
  `// Match static /projects/inbox before dynamic /projects/:teamSlug.`
- Komentar shortcut jika ada batas sementara (`docs/ponytail.md`):
  `// shortcut: <batas yang diketahui>, <kapan harus di-upgrade>`

---

## 2. Pembersihan 173 `console.*` & Kebocoran Keamanan

Audit `apps/web/src` menemukan **173 panggilan `console.log/warn/error`**, termasuk kebocoran token di `http.ts`.

### Aturan Logging di `apps/frontend`
1. **Dilarang keras** mencetak token, header `Authorization`, atau `tokenPreview` ke `console.*` di kondisi apa pun.
2. **Hapus seluruh `console.log` debug per request / per render** dan hapus seluruh emoji (`🌐`, `🔧`, `📡`, `⚠️`, `❌`, `🚨`).
3. **Tangani error untuk user di UI, bukan hanya di console**: tampilkan pesan error yang jelas melalui state error komponen atau toast/alert. Gunakan `console.error("[scope]", message)` hanya pada kegagalan tak terduga saat development jika memang membantu debugging.

---

## 3. Kualitas TypeScript & `svelte-check`

- Jalankan `bun run check` (`svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json`) setiap selesai memigrasi satu fitur.
- **0 `@ts-ignore`**, **0 `@ts-expect-error`**, dan hindari `any` pada props, API response, maupun event handler.
- Nonaktifkan `"allowJs": true` / `"checkJs": true` di `tsconfig.app.json` jika seluruh source file sudah 100% TypeScript (`.ts` dan `.svelte` dengan `<script lang="ts">`).

---

## 4. Standar UI & Craftsmanship (`docs/ANTISLOP-ID.md`)

Saat membangun ulang komponen di Svelte 5, jangan hanya menyalin bug UI lama. Pastikan setiap halaman lulus pemeriksaan dasar berikut:

1. **Tiga state wajib (R-27)**: Setiap halaman yang memuat data dari API wajib punya **loading state** (skeleton/loader), **empty state** (pesan spesifik + CTA aksi nyata), dan **error state** (pesan error + tombol coba lagi).
2. **Responsivitas mobile (R-03)**: Tidak ada overflow horizontal, tabel lebar (Backlog, Planning, Execution, Gantt) dibungkus container `overflow-x-auto`, dan tap target tombol nyaman disentuh.
3. **Aksesibilitas keyboard (R-32)**: Modal bisa ditutup dengan `Escape`, link navigasi memakai elemen `<a>` nyata (`Link.svelte`), dan focus ring terlihat saat navigasi dengan `Tab`.
4. **Animasi terukur (R-19)**: Transisi `svelte/transition` dipakai seperlunya (modal, dropdown, panel) untuk kejelasan konteks, bukan memadukan animasi berlebihan di setiap kartu.
5. **Copywriting natural (R-02 & R-16)**: Tidak menggunakan karakter em dash (U+2014), tidak menggunakan buzzword generik, dan tombol CTA spesifik terhadap aksi.

---

## 5. Delivery Gate per Fitur

Centang seluruh poin sebelum menandai satu fitur selesai dimigrasi:

- [ ] Tidak ada file yang melebihi ~300 baris tanpa alasan kuat (komponen besar sudah dipecah berdasarkan tanggung jawab nyata).
- [ ] Seluruh props berada di dalam `<script lang="ts">` komponen terkait (tidak membuat file `*Props.ts` terpisah).
- [ ] Seluruh komentar lolos checklist `docs/ANTI_SLOP_CODE.md` (tidak ada banner `// ───`, narasi langkah, atau komentar obvious).
- [ ] Tidak ada `console.log` debug tersisa dan tidak ada token yang dicetak ke console.
- [ ] `bun run check` lulus dengan 0 error dan 0 warning kritis.
- [ ] Halaman sudah diuji langsung di browser pada ukuran desktop dan mobile dengan backend `apps/server` aktif.
