# 05. Spesifikasi Alur: Graph, Gantt, Requirements, SRS, dan Analytics

Dokumen ini merinci spesifikasi UX mobile-first untuk 5 fitur berdensitas tinggi di Amertask yang biasanya rusak di layar kecil jika tidak dirancang khusus.

---

## 1. Task Dependency Graph & Gantt (`/projects/:teamSlug/graph`)

### Alur & Data Existing
- Endpoint:
  - `GET /teams/:teamSlug/graph` (mengembalikan nodes task, dependencies, jadwal, dan critical path)
  - `POST /teams/:teamSlug/dependencies` (tambah relasi dependensi antar task)
  - `DELETE /teams/:teamSlug/dependencies` (hapus relasi dependensi)
  - `POST /teams/:teamSlug/schedule` (jalankan CPM auto-reschedule dari task pemicu)
- Halaman memiliki 2 mode tampilan utama: **Dependency Graph** dan **Gantt Chart** (diganti lewat `Tabs` di bagian atas).

### 1.1. Mode Dependency Graph (`@xyflow/svelte`)
- **Mobile (`< 768px`)**:
  - Toolbar ringkas 1 baris: Toggle `Graph / Gantt` + tombol aksi `Jadwalkan Ulang` (`POST /schedule`) + tombol `+ Dependensi` (membuka `ResponsiveDialog` pilih Task Asal -> Task Tujuan, karena menarik garis handle antar node dengan jari di layar 375px sulit dilakukan!).
  - Kanvas `<SvelteFlow>` mengisi tinggi layar tersisa (`h-[calc(100dvh-14rem)]`) dengan `Controls` (zoom in/out/fitView) berukuran sentuh nyaman dan legenda ringkas (`Jalur Kritis` vs `Normal`).
  - Tap sebuah node -> membuka **Bottom `Drawer`** berisi detail task (judul, status, tanggal mulai/selesai, durasi jam, daftar dependensi, tombol hapus dependensi, dan tombol `Reschedule dari Task Ini`).
- **Desktop (`>= 768px`)**:
  - Kanvas penuh (`h-[calc(100dvh-10rem)]`) mendukung drag-connect handle langsung antar `TaskGraphNode` + `MiniMap` di kanan bawah + side panel/dialog detail node saat diklik.
- **Visual Node (`TaskGraphNode.svelte`)**:
  - Kartu tajam (`rounded-lg border bg-card`), aksen border kiri warna prioritas, dan ring warna `--accent` (Warm Gold) khusus untuk node pada **Critical Path**. Tanpa glow blur berlebihan.

### 1.2. Mode Gantt Chart (`CustomGanttChart` + `GanttView`)
- **Kontrol Atas**:
  - Filter status/prioritas, toggle "Tampilkan Hanya Critical Path", pemilih skala zoom (`Hari`, `Minggu`, `Bulan`), dan tombol `Export PNG` (`html-to-image`).
- **Mobile (`< 768px`)**:
  - Kolom nama task kiri dibuat ringkas & sticky (`w-36 shrink-0 sticky left-0 bg-card border-r`) sementara area timeline kanan dapat digeser horizontal dengan halus (`overflow-x-auto touch-pan-x`).
  - Tap sebuah bar task -> membuka **Bottom `Drawer`** detail jadwal (jangan mengandalkan hover tooltip di mobile karena tidak ada mouse!).
- **Desktop (`>= 768px`)**:
  - Kolom nama task kiri lebih lebar (`w-64`), hover bar menampilkan `GanttTooltip` melayang dengan perhitungan batas viewport agar tidak terpotong di tepi layar.

---

## 2. Requirements FR & NFR (`/projects/:teamSlug/requirements`)

### Alur & Data Existing
- Endpoint:
  - `GET/POST /teams/:teamSlug/requirements`
  - `PATCH/DELETE /teams/:teamSlug/requirements/:id`
  - `POST /teams/:teamSlug/requirements/ai-generate` (kirim `issueId` / judul & deskripsi backlog -> menerima draft array `fr` & `nfr`)
  - `GET /teams/:teamSlug/requirements/google-docs` & `POST /teams/:teamSlug/requirements/google-docs/copy`

### Desain Mobile-First
- **Ringkasan Atas (`RequirementsSummary`)**: 3 metrik kompak sejajar (`grid-cols-3 gap-2`): Total FR, Total NFR, dan jumlah `MUST`.
- **Aksi Utama**:
  - Tombol `+ Tambah Manual`, tombol `Generate dari Backlog (AI)`, dan tombol `Salin ke Google Docs`.
  - Di mobile: tombol utama sejajar rapi (`grid-cols-2` + menu overflow atau `flex-wrap` dengan `min-h-11`).
- **Tampilan Daftar**:
  - Mobile (`< 768px`): Gunakan `Tabs` (`Functional (FR)` dan `Non-Functional (NFR)`) agar layar tidak terlalu panjang, berisi kartu item menampilkan kode (`FR-01` / `NFR-01`), badge prioritas (`MUST`/`SHOULD`/`COULD`), kategori NFR (jika NFR), deskripsi, acceptance criteria (collapsible/ringkas), dan aksi Edit/Hapus.
  - Desktop (`>= 768px`): Boleh tetap Tabs atau split 2 kolom (`lg:grid-cols-2`: FR di kiri, NFR di kanan) dengan `Table` atau kartu padat.
- **Alur AI Generate (`AiGenerateModal` -> `AiGenerateResultModal` via `ResponsiveDialog`)**:
  1. Pilih issue backlog sumber (atau isi konteks) -> klik `Buat Draft` (tampilkan state loading yang jelas karena panggilan OpenRouter butuh beberapa detik).
  2. Tampilkan daftar draft FR/NFR yang dihasilkan dengan checkbox pilih & field edit inline.
  3. Klik `Simpan Terpilih` -> simpan item terpilih ke database lalu refresh daftar.

---

## 3. SRS Document (`/projects/:teamSlug/srs`)

### Alur & Data Existing
- Endpoint:
  - `GET /teams/:teamSlug/srs`
  - `PUT /teams/:teamSlug/srs`
  - `POST /teams/:teamSlug/srs/ai-generate-section` (generate 1 section tertentu berbasis konteks tim)
  - `GET /teams/:teamSlug/srs/google-docs` & `POST /teams/:teamSlug/srs/google-docs/copy`
- Struktur 3 kelompok section SRS:
  1. **Bagian 1 (Pendahuluan)**: `purpose`, `scope`, `glossary` (array `{ term, definition }`)
  2. **Bagian 2 (Deskripsi Umum)**: `productPerspective`, `productFunctions`, `userCharacteristics` (array `{ role, description }`), `generalConstraints`
  3. **Bagian 3 (Antarmuka Eksternal)**: `uiRequirements`, `hardwareInterface`, `softwareInterface`, `commInterface`
  4. **Lampiran Otomatis**: Pratinjau Requirements (`SrsRequirementsPreview`) yang dibaca langsung dari data FR/NFR tim.

### Desain Mobile-First
- **Header SRS**: Menampilkan versi dokumen (`v1.0`), indikator progres kelengkapan (`7/11 bagian terisi`), tombol `Salin ke Google Docs`, dan tombol `Simpan SRS`.
- **Navigasi Section**:
  - Mobile (`< 1024px`): Tabs horizontal atau Select dropdown lompat ke bagian (`1. Pendahuluan`, `2. Deskripsi Umum`, `3. Antarmuka`, `4. Requirements`) + bar simpan sticky di bawah saat ada perubahan belum disimpan.
  - Desktop (`>= 1024px`): Daftar isi (Table of Contents) sticky di kiri (`w-60`) menampilkan centang bagian yang sudah terisi, dan editor dokumen bersih di kanan (`max-w-3xl`).
- **Setiap Field Editor (`SrsSection.svelte`)**:
  - Label jelas + bantuan singkat 1 baris + tombol `Isi dengan AI` di kanan label (dengan spinner lokal per field agar user tetap bisa mengedit field lain).
  - Untuk `glossary` dan `userCharacteristics` (`SrsJsonFieldEditor.svelte`): daftar pasangan input terstruktur (tombol `+ Tambah Baris` dan hapus per baris), **bukan textarea JSON mentah**, bertumpuk vertikal di mobile dan 2 kolom di `sm:`.

---

## 4. Analytics (`/projects/:teamSlug/analytics`)

### Alur & Data Existing
- Endpoint: `GET /teams/:teamSlug/analytics?from=...&to=...`
- Data nyata dari backend: `summary` (total, selesai, dalam proses, tingkat penyelesaian), `byStatus`, `byPriority`, `byAssignee`, dan `completionTrend`.

### Desain Mobile-First
- **Filter Rentang Waktu**: Segmented preset (`7 Hari`, `30 Hari`, `90 Hari`) yang ramah sentuhan di mobile + opsi rentang tanggal custom.
- **Kartu KPI**: Grid `grid-cols-2 gap-3 lg:grid-cols-4` dengan angka `tabular-nums`.
- **Grafik (`ChartCanvas.svelte` berbasis `chart.js` + `{@attach}`)**:
  - Mobile: 1 kolom (`space-y-4`), tinggi kanvas terukur (`h-64`) agar label sumbu tidak bertumpuk; warna grafik dibaca dari CSS variables tema aktif sehingga **otomatis kontras baik di Light Mode maupun Dark Mode** (R-34).
  - Desktop (`lg:grid-cols-2`): Distribusi Status & Distribusi Prioritas berdampingan di baris atas; Tren Penyelesaian (line/bar chart) dan Beban per Anggota di baris bawah.
- **Empty State**: Jika belum ada issue pada rentang tanggal terpilih, tampilkan pesan spesifik ("Belum ada data issue pada rentang waktu ini") alih-alih kanvas kosong.
