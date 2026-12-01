# 00. Design Brief & Aturan Wajib untuk AI Redesign Amertask

Dokumen ini adalah kontrak kerja untuk AI coding agent yang akan mengerjakan migrasi sekaligus **redesign Mobile-First** frontend Amertask di `apps/frontend` menggunakan **Svelte 5 + Tailwind CSS v4 + shadcn-svelte + `@lucide/svelte`**.

Dokumen ini melengkapi rencana arsitektur teknis di `refactoring/web/` dengan fokus penuh pada **desain antarmuka, pengalaman pengguna (UX) mobile-first, pemetaan alur nyata aplikasi, dan larangan keras pola AI slop**.

---

## 1. Daftar 7 Dokumen Desain (`refactoring/design/`)

1. `00-design-brief-and-rules.md` (dokumen ini): Konteks produk, daftar kesalahan UI lama yang harus diperbaiki, dan aturan wajib dari `docs/`.
2. `01-design-system-and-tokens.md`: Setup `shadcn-svelte` di Vite 8 + Tailwind v4 (`@theme inline`), palet Amerta Light & Dark mode yang lolos WCAG AA, tipografi, spacing, radius, dan katalog komponen.
3. `02-mobile-first-navigation-and-layout.md`: Shell mobile-first (bottom nav + top bar + drawer), transisi ke desktop collapsible sidebar, pola `ResponsiveDialog` (Drawer di mobile, Dialog di desktop), dan pola Card List ke Table.
4. `03-flows-public-auth-onboarding.md`: Alur layar dan spesifikasi UX untuk `/`, `/auth/login`, `/auth/register`, `/join/:teamSlug`, `/home`, `/home/new-project`, `/home/settings`, dan `/projects/inbox`.
5. `04-flows-project-workflow.md`: Alur layar untuk 8 modul kerja tim: `Overview`, `Backlog`, `Triage`, `Planning`, `Execution`, `Issues Board`, `Team & Member Detail`, dan `Project Settings`.
6. `05-flows-graph-gantt-docs-analytics.md`: Alur layar mobile-first untuk fitur berat: `Task Dependency Graph` (`@xyflow/svelte`), `Gantt Chart`, `Requirements` (FR/NFR + AI + Google Docs), `SRS`, dan `Analytics` (`chart.js`).
7. `06-ai-execution-protocol-and-gate.md`: Urutan eksekusi untuk AI, scope guardrail, dan Delivery Gate gabungan (`ANTISLOP-ID.md` + `ANTI_SLOP_CODE.md` + `shadcn` audit checklist + `svelte-check`).

---

## 2. Identitas Produk Amertask (Fakta Nyata, Dilarang Mengarang)

AI wajib merancang UI berdasarkan **kapabilitas nyata Amertask** yang benar-benar didukung oleh `apps/server`:

- **Apa itu Amertask**: Sistem manajemen proyek & rekayasa perangkat lunak/konstruksi/tugas berbasis tim dengan alur kerja terstruktur dari ide hingga dokumentasi.
- **Alur kerja nyata yang ada di backend**:
  1. **Workspace & Tim**: Pembuatan tim/proyek (`konstruksi`, `it`, `tugas`), undangan link berbasis token (`/join/:teamSlug?token=...`), manajemen peran (`owner`, `pm`, `admin`, `member`), pengaturan proyek & integrasi URL Google Docs.
  2. **Alur Kerja Tugas**: `Triage` (terima/tolak laporan masuk) -> `Backlog` -> `Planning` (penjadwalan & estimasi jam, lalu **Promote** ke Execution) -> `Execution` (eksekusi & status terhambat/blocked) -> `Issues Board` (papan status aktif).
  3. **Penjadwalan & Grafik**: `Task Dependency Graph` (DAG dependensi antar task + Critical Path Method / CPM + auto-reschedule) dan `Custom Gantt Chart` (ekspor PNG).
  4. **Dokumentasi & AI**: `Requirements` (FR & NFR, generate draft dengan AI OpenRouter, salin ke Google Docs) dan `SRS Document` (Software Requirements Specification multi-section, generate per section dengan AI, ekspor ke Google Docs).
  5. **Monitoring**: `Team Overview`, `Analytics` (ringkasan, distribusi status/prioritas/assignee, tren penyelesaian), dan `Inbox` (notifikasi).
- **DILARANG mengarang fitur yang tidak ada** di copywriting maupun UI: jangan menulis "command palette", "integrasi GitLab/Bitbucket", "burndown otomatis", "SOC 2", atau statistik karangan seperti "10.000+ pengguna aktif".

---

## 3. Audit Masalah UI Lama (`apps/web`) yang Wajib Diperbaiki

Redesign bukan sekadar ganti warna; AI harus memperbaiki 6 cacat nyata dari `apps/web`:

| Cacat di `apps/web` | Aturan `docs/ANTISLOP-ID.md` | Perbaikan Wajib di Redesign |
| --- | --- | --- |
| Tombol kuning `#F4D35E` memakai teks putih (`HeroSection.tsx`) | R-25 (Kontras WCAG AA gagal, ~1.48:1) | Wajib pakai teks gelap `#16201C` di atas permukaan gold (rasio >10:1) |
| Tombol `"Pelajari Selengkapnya"` tidak punya aksi (`HeroSection.tsx`) | R-26, C-2 (Elemen mati) | Hubungkan ke `#fitur` nyata dengan smooth scroll, atau hapus jika tidak diperlukan |
| Klaim `"10.000+ pengguna aktif"`, `"command palette"`, `"GitLab/Bitbucket"` | R-17, R-36, C-5 (Klaim fiktif) | Hapus seluruh angka palsu dan ganti dengan fakta fitur nyata Amertask |
| Glow blob `blur-[80px]` di setiap card + radius ekstrem `rounded-[2rem]` | R-11, R-13, R-14 | Hapus glow dekoratif; gunakan border tipis tajam, elevation bersih, dan radius konsisten (`0.5rem` / `0.75rem`) |
| Tidak ada Light Mode (hanya Dark mode dipaksa di `lib/theme.ts`) | R-21, R-34 | Bangun Light Mode (`Amerta Paper`) dan Dark Mode (`Amerta Night`) yang sama-sama berfungsi penuh & lolos WCAG AA |
| Layout desktop-first (tabel lebar di layar 375px, modal besar di mobile, sidebar tersembunyi) | R-03 (Mobile bukan afterthought) | Mulai seluruh layout dari viewport `375px`: Bottom Nav, `Drawer` bawah untuk form/modal, dan tampilan Card List di mobile yang naik menjadi Table di `md:`/`lg:` |

---

## 4. Ringkasan Aturan Ketat dari `docs/` untuk AI Pelaksana

1. **Mobile-First Sejati (R-03)**: Tulis kelas Tailwind default untuk mobile (`375px`), lalu skala naik dengan `sm:`, `md:`, `lg:`, `xl:`. Minimum tap target tombol dan link interaktif adalah `44px` (`min-h-11` / `h-11` di mobile). Nol overflow horizontal di semua halaman.
2. **Anti Slop Visual (R-01 sampai R-31)**:
   - Dilarang gradient biru-ungu/biru-cyan/ungu-pink, background grid kotak-kotak, glassmorphism di semua elemen (maksimal 1 aksen seperti sticky header), dan ikon AI generik (`Sparkles`, `Wand2`, `Zap` sebagai dekorasi fitur). Untuk tombol aksi AI nyata (Requirements/SRS AI generate), gunakan label jelas + ikon fungsional relevan (`FilePlus2`, `Bot`, atau tanpa ikon jika teks sudah tegas).
   - Dilarang karakter em dash (U+2014) di seluruh copywriting UI maupun dokumentasi (R-02).
   - Dilarang CTA generik ("Get Started", "Learn More", "Mulai Eksplorasi"); gunakan CTA spesifik ("Buat Proyek Pertama", "Masuk ke Workspace", "Lihat Alur Kerja").
3. **Wajib 3 State Data (R-27)**: Setiap layar yang membaca API wajib merender **Loading** (`Skeleton`), **Empty** (pesan + aksi kontekstual), dan **Error** (pesan jelas + tombol Muat Ulang).
4. **Aksesibilitas Keyboard (R-32)**: Seluruh elemen interaktif dapat diakses via `Tab`, aktif via `Enter`/`Space`, modal/drawer/popover tertutup dengan `Escape` (otomatis terjamin oleh `shadcn-svelte` / `bits-ui`), dan focus ring selalu terlihat.
5. **Komentar Ringkas & Pragmatis (`ponytail.md` & `ANTI_SLOP_CODE.md`)**: Tidak membuat wrapper abstrak yang tidak diminta; komentar maksimal 1 baris hanya untuk alasan (`why`), tanpa banner `// ───` dan tanpa `console.log` debug.
