# 04. Spesifikasi Alur: 8 Modul Workflow Inti Proyek

Dokumen ini merinci alur pengguna yang sudah ada dan desain mobile-first untuk 8 halaman kerja inti di bawah `/projects/:teamSlug/*`. Semua halaman ini dibungkus `ProjectShell` dan menggunakan pola `PageHeader`, `ResponsiveDialog`, serta Card List -> Table dari `02-mobile-first-navigation-and-layout.md`.

---

## 1. Team Overview (`/projects/:teamSlug`)

### Alur & Data Existing
- Endpoint: `GET /teams/:teamSlug` (mengembalikan metadata tim + `stats`), `GET /users/me/activity`.
- Menampilkan ringkasan proyek (nama, jenis proyek, periode mulai/selesai, deskripsi singkat), kartu statistik progres, tautan pintas ke modul kerja utama, dan daftar aktivitas terbaru.

### Desain Mobile-First
- **Mobile**:
  - Kartu header proyek ringkas (nama tim, badge tipe, periode tanggal).
  - Grid metrik 2x2 (`grid-cols-2 gap-3`): Total Issue, Sedang Dikerjakan, Selesai, Anggota Tim (angka `tabular-nums`, tanpa angka karangan).
  - Bagian "Aksi Cepat" (horizontal scroll atau grid 2x2 tap target `min-h-11`): Tambah Backlog, Buka Planning, Lihat Board, Generate SRS.
  - Daftar aktivitas terbaru 1 kolom (`ActivityItem`).
- **Desktop (`lg:`)**: Grid metrik 4 kolom (`lg:grid-cols-4`), diikuti layout 2 kolom (`lg:grid-cols-3`: 2 kolom ringkasan progres & modul, 1 kolom feed aktivitas).

---

## 2. Backlog (`/projects/:teamSlug/backlog`)

### Alur & Data Existing
- Endpoint: `GET/POST /teams/:teamSlug/issues`, `PATCH/DELETE /issues/:id`, `POST /teams/:teamSlug/export/docs` (`type: "backlog"`).
- Fitur: Tab kategori/filter backlog (`BacklogTabs`), pencarian, filter prioritas, tambah/edit/hapus item lewat `BacklogModal`, dan ekspor ke Google Docs (`ExportToDocsButton`).

### Desain Mobile-First
- **Header**: Judul `Backlog`, CTA `+ Tambah` + tombol `Export Docs`.
- **Tabs & Filter**: Tabs scrollable di mobile (`overflow-x-auto`), input pencarian full-width.
- **Data View**:
  - Mobile (`md:hidden`): Kartu per item menampilkan `#nomor`, badge prioritas, judul, target user/assignee, dan menu aksi (Edit, Hapus).
  - Desktop (`hidden md:block`): `Table` dengan kolom Nomor, Judul & Deskripsi singkat, Prioritas, Target User, Assignee, Aksi.
- **Modal (`BacklogModal` via `ResponsiveDialog`)**: Form judul, deskripsi, prioritas (`urgent`/`high`/`medium`/`low`), label, assignee, dan alasan (`reason`).

---

## 3. Triage (`/projects/:teamSlug/triage`)

### Alur & Data Existing
- Endpoint: `GET /teams/:teamSlug/triage`, `POST /triage/:id/accept`, `POST /triage/:id/decline`.
- Menampilkan daftar issue yang belum di-triage (`is_triaged = false`). User dapat **Terima** (masuk ke backlog/planning dengan prioritas & assignee opsional) atau **Tolak** (dengan alasan penolakan).

### Desain Mobile-First
- **Mobile**: Kartu fokus satu per satu (`space-y-3`) menampilkan sumber laporan (`manual`/`email`/`slack`), judul, deskripsi, pelapor, dan 2 tombol penuh sejajar di bagian bawah kartu (`min-h-11`): `Tolak` (outline destructive) dan `Terima` (primary).
- Menekan `Terima` atau `Tolak` membuka `ResponsiveDialog` konfirmasi ringkas (opsi prioritas/assignee saat terima, atau input alasan saat tolak).
- **Desktop (`lg:`)**: Daftar kartu dengan lebar terbatas (`max-w-4xl`) atau master-detail 2 kolom agar reviewer dapat memindai banyak item dengan cepat.
- **Empty State**: "Semua laporan sudah ditinjau" + tombol menuju `Backlog`.

---

## 4. Planning (`/projects/:teamSlug/planning`)

### Alur & Data Existing
- Endpoint: `GET/POST /teams/:teamSlug/plannings`, `GET /teams/:teamSlug/plannings/:number`, `PATCH/DELETE /teams/:teamSlug/plannings/:planningId`, `POST /teams/:teamSlug/plannings/:planningId/promote`, `POST /teams/:teamSlug/export/docs` (`type: "planning"`).
- Fitur khas:
  1. `PlanningGoal` & `PlanningProgressBar` menampilkan ringkasan progres item `planned`, `in_execution`, `completed`, `cancelled`.
  2. CRUD planning (`PlanningModal`: judul, deskripsi, `plan_info`, `priority`, `assignee_id`, `start_date`, `due_date`, `estimated_hours`).
  3. **Promote ke Execution (`PromoteConfirmModal`)**: memvalidasi kelengkapan jadwal/assignee lalu mempromosikan planning menjadi issue aktif di Execution.

### Desain Mobile-First
- **Progress Card**: Ringkasan progres yang ringkas (bar progres + 3 angka utama: Direncanakan, Berjalan, Selesai).
- **Data View**:
  - Mobile (`md:hidden`): Kartu planning menampilkan `#nomor`, badge status & prioritas, judul, rentang tanggal (`start_date` -> `due_date`), estimasi jam (`tabular-nums`), assignee, serta tombol aksi cepat `Promote` (untuk status `planned`) dan menu `Edit`/`Hapus`.
  - Desktop (`hidden md:block`): `Table` lengkap dengan kolom status, jadwal, estimasi, assignee, dan tombol `Promote` inline.
- **Form (`PlanningModal`) & Konfirmasi (`PromoteConfirmModal`)**: Menggunakan `ResponsiveDialog` dengan input tanggal yang nyaman di mobile (`DatePicker` berbasis `Popover` + `Calendar` di desktop, atau native date input / drawer calendar di mobile agar tidak terpotong layar).

---

## 5. Execution (`/projects/:teamSlug/execution`)

### Alur & Data Existing
- Endpoint: `GET /teams/:teamSlug/issues` (filter status eksekusi: `todo`, `in_progress`, `in_review`, `bug`, `done`, `cancelled`), `PATCH /issues/:id`, `POST /teams/:teamSlug/export/docs` (`type: "execution"`).
- Fitur khas:
  - Perubahan status eksekusi (`ExecutionModal`), pelaporan hambatan (`ExecutionBlockedModal`), dan ekspor laporan Execution ke Google Docs.

### Desain Mobile-First
- **Filter Status**: Bar filter horizontal chips (`Semua`, `Todo`, `Dikerjakan`, `Review`, `Bug`, `Selesai`) di mobile agar pindah fokus status cukup 1 tap.
- **Data View**:
  - Mobile (`md:hidden`): Kartu execution menampilkan `StatusBadge`, judul, assignee, tanggal update terakhir, dan tombol cepat `Ubah Status` / `Laporkan Hambatan`.
  - Desktop (`hidden md:block`): `Table` dengan kolom Nomor, Tugas, Status (`StatusBadge`), Prioritas, Assignee, Terakhir Diperbarui, dan Aksi.

---

## 6. Issues Board (`/projects/:teamSlug/issues`)

### Alur & Data Existing
- Endpoint: `GET/POST /teams/:teamSlug/issues`, `PATCH/DELETE /issues/:id`.
- Menampilkan papan status issue (`Backlog`, `Todo`, `In Progress`, `In Review`, `Bug`, `Done`).

### Desain Mobile-First (Sangat Penting!)
Kanban 5 sampai 6 kolom menyamping sangat melelahkan di layar 375px. Gunakan dua mode otomatis:
- **Mobile (`< 768px`)**: **Status Tab Switcher** di atas (`overflow-x-auto`, setiap tab menampilkan nama status + badge jumlah item). Di bawahnya tampil 1 kolom kartu tugas (`TaskCard`) penuh lebar yang mudah dibaca, lengkap dengan tombol ganti status cepat (`DropdownMenu` di kanan atas kartu, tap target `44x44px`).
- **Desktop (`>= 768px`)**: Papan multi-kolom horizontal (`flex gap-4 overflow-x-auto pb-4`) dengan lebar kolom tetap (`w-72 shrink-0`), header kolom menampilkan nama status + counter, dan tombol `+` tambah issue langsung pada kolom terkait.

---

## 7. Team Directory & Member Detail (`/projects/:teamSlug/team` & `/team/:userId`)

### Alur & Data Existing
- Endpoint:
  - `GET /teams/:teamSlug/members`
  - `GET /teams/:teamSlug/members/:memberId`
  - `DELETE /teams/:teamSlug/members/:memberId` (khusus `owner`/`admin`/`pm`)
  - `POST /teams/:teamSlug/leave`
  - `POST /teams/:teamSlug/invite` (buat link undangan berbasis role & masa berlaku, khusus `owner`/`admin`/`pm`)

### Desain Mobile-First
- **`TeamDirectoryPage`**:
  - Header menampilkan jumlah anggota + tombol `Undang Anggota` (hanya muncul jika `userRole` adalah `owner`, `admin`, atau `pm`).
  - Mobile: Daftar `MemberCard` 1 kolom (avatar, nama, email, badge peran, tap untuk buka detail). Desktop: Grid `sm:grid-cols-2 lg:grid-cols-3`.
  - `InviteMemberModal` (`ResponsiveDialog`): pilih peran (`member`/`pm`/`admin`), pilih durasi berlaku, generate tautan, lalu tampilkan field read-only + tombol `Salin Tautan` dengan feedback instan.
- **`MemberDetailPage` (`/team/:userId`)**:
  - Tombol kembali ke `/projects/:teamSlug/team`.
  - Kartu profil anggota + ringkasan beban issue yang ditugaskan kepadanya.
  - Zona aksi sesuai role: `Keluar dari Tim` (jika melihat profil sendiri & bukan owner tunggal) atau `Keluarkan Anggota` (jika requester `owner`/`admin`/`pm`) dengan dialog konfirmasi yang jelas.

---

## 8. Project Settings (`/projects/:teamSlug/settings`)

### Alur & Data Existing
- Endpoint: `GET/PATCH /teams/:teamSlug/settings`, `DELETE /teams/:teamSlug`.
- 3 bagian pengaturan:
  1. **Informasi Proyek (`ProjectInfoSection`)**: Nama, jenis proyek (`it`/`konstruksi`/`tugas`), deskripsi, perusahaan, area kerja, tanggal mulai/selesai, repo GitHub.
  2. **Integrasi Google Docs (`ProjectIntegrationsSection`)**: Toggle `separateDocsEnabled` (1 dokumen utama vs URL terpisah untuk Backlog, Planning, Execution, Requirements, SRS) + panduan singkat berbagi akses ke service account.
  3. **Akses & Zona Berbahaya (`ProjectAccessSection`)**: Informasi peran saat ini dan aksi `Hapus Proyek` (khusus `owner`, wajib konfirmasi ketik nama/slug proyek di `ResponsiveDialog`).

### Desain Mobile-First
- **Mobile**: Tabs horizontal di atas (`Info`, `Integrasi`, `Akses`) + tombol `Simpan Perubahan` sticky di bawah area form (`min-h-11 w-full`) yang aktif ketika ada perubahan (`isDirty`).
- **Desktop (`md:`)**: Navigasi tab vertikal di kiri (`w-56`) + panel form di kanan (`max-w-2xl`).
- Jika `userRole === "member"` (read-only), tampilkan `Alert` info bahwa hanya `owner`/`admin`/`pm` yang dapat mengubah pengaturan dan nonaktifkan tombol simpan.
