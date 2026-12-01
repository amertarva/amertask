# 03. Spesifikasi Alur: Landing, Auth, Join, Onboarding, Settings, dan Inbox

Dokumen ini memetakan alur pengguna yang sudah ada dan spesifikasi redesign mobile-first untuk 8 halaman di luar ruang kerja proyek (`/` sampai `/projects/inbox`).

---

## 1. Landing Page (`/`)

### Tujuan & Perbaikan Wajib dari `apps/web`
- Hapus seluruh elemen slop lama: klaim `"10.000+ pengguna aktif"`, tombol mati `"Pelajari Selengkapnya"`, klaim palsu "command palette" & "GitLab/Bitbucket", glow blob `blur-[80px]`, dan tombol kuning berteks putih.
- Fokuskan narasi pada **alur kerja nyata Amertask**: merencanakan proyek, melacak dependensi/Gantt, menyusun Requirements & SRS dibantu AI, hingga ekspor langsung ke Google Docs.

### Struktur Section (Berbasis Konten Nyata, R-05 & C-3)
1. **Sticky Navbar (`h-16`)**:
   - Kiri: Logo `amertask.svg` + teks `Amertask`.
   - Kanan (Mobile): Theme Toggle (Light/Dark) + tombol menu `Sheet` (link `#alur-kerja`, `#fitur`, `Masuk`, `Daftar`).
   - Kanan (Desktop `md:`): Link anchor nyata (`#alur-kerja`, `#fitur`), Theme Toggle, tombol `Masuk` (`/auth/login`), dan CTA `Buat Workspace` (`/auth/register`, warna `--accent` + teks `--accent-foreground` gelap).
2. **Hero Section (Mobile-First 1 Kolom -> Desktop 12 Kolom)**:
   - Headline konkret dan ringkas (tanpa buzzword AI): fokus pada manajemen proyek terstruktur dari backlog hingga dokumentasi SRS.
   - Subheadline 2 baris menjelaskan siapa penggunanya (tim IT, konstruksi, dan proyek akademik/tugas).
   - 2 CTA fungsional penuh (`w-full sm:w-auto min-h-11`):
     - Utama: `Mulai Buat Proyek` -> `/auth/register` (atau `/home` jika `authState.isAuthenticated`).
     - Sekunder: `Lihat Alur Kerja` -> anchor nyata `href="#alur-kerja"`.
   - Visual Preview nyata: Preview antarmuka Amertask yang rapi (di mobile: tampilan ringkas 1 kartu tab yang bisa diklik ganti antara `Planning`, `Board`, `Graph`, `SRS`; di desktop: preview dashboard terstruktur yang responsif terhadap Light/Dark mode).
   - Mitra/Partner (hanya jika relevan dan nyata): Tampilkan logo nyata dari `public/partnership/` (`freelinkd.svg`, `smkn31jkt.svg`) secara jujur **tanpa angka statistik karangan**.
3. **Section `#alur-kerja` (Alur Proyek Nyata)**:
   - Jangan pakai template "How It Works 3 langkah bulat" (R-05). Sajikan alur nyata 4 tahap kerja Amertask (`Triage & Backlog` -> `Planning & Gantt` -> `Execution & Board` -> `Requirements, SRS & Google Docs`) dalam tata letak asimetris atau tab interaktif yang bisa dijelajahi pengguna.
4. **Section `#fitur` (Fitur Nyata Tanpa Kartu Copy-Paste, R-14)**:
   - Variasikan ukuran/layout blok sesuai bobot konten:
     - Blok utama: **Task Dependency Graph (CPM) & Gantt Chart** (penjadwalan otomatis dan critical path).
     - Blok sekunder: **AI Requirements (FR/NFR) & SRS Generator** + **Export Google Docs**.
     - Blok sekunder: **Multi-Role Team Workspace** (`owner`, `pm`, `admin`, `member`) & **Analytics**.
5. **Footer Ringkas (Bukan Template 4 Kolom Kosong, R-05)**:
   - Cukup 1 baris/2 kolom ringkas berisi brand Amertask, tautan nyata (`Alur Kerja`, `Fitur`, `Masuk`, `Daftar`), dan hak cipta. Tidak boleh ada link mati ke halaman yang tidak ada (R-24).

---

## 2. Autentikasi (`/auth/login` & `/auth/register`)

### Alur Pengguna Existing
- Membaca optional query `?redirect=...` (misalnya saat user diarahkan dari `/join/:teamSlug?token=...`).
- `Login`: input `email`, `password` (dengan toggle tampilkan/sembunyikan password) -> `authState.login()` -> redirect ke `redirect` atau `/home`.
- `Register`: input `name`, `email`, `password` (min 6 karakter) -> `authState.register()` -> redirect ke `redirect` atau `/home`.
- Jika `authState.isAuthenticated` sudah true saat halaman dibuka, langsung redirect ke `/home`.

### Desain Mobile-First
- **Mobile (`< 1024px`)**: Form tunggal bersih di tengah layar (`min-h-[100dvh] px-4 py-8`), header kecil berisi logo Amertask + tombol kembali ke `/` + Theme Toggle. Semua input `h-11` dengan `autocomplete` yang tepat (`email`, `current-password`, `new-password`, `name`).
- **Desktop (`lg:grid-cols-2`)**: Panel kiri berisi identitas visual Amerta yang tenang (ringkasan singkat ruang kerja tanpa glow berlebihan); panel kanan berisi form autentikasi terpusat (`max-w-md`).
- Validasi inline per field + `Alert` error API yang jelas jika kredensial salah atau email sudah terdaftar.

---

## 3. Halaman Undangan Tim (`/join/:teamSlug?token=...`)

### Alur Pengguna Existing (`JoinTeamInviteAlert`)
1. Ambil `teamSlug` dari route params dan `token` dari `router.searchParams.get("token")`.
2. Jika `token` kosong -> tampilkan `Alert` error ("Tautan undangan tidak lengkap") + tombol ke `/home`.
3. Jika user **belum login**:
   - Tampilkan kartu undangan yang mengajak user masuk atau mendaftar terlebih dahulu dengan menyertakan `?redirect=/join/${teamSlug}?token=${encodeURIComponent(token)}` agar otomatis kembali ke halaman undangan setelah login.
4. Jika user **sudah login**:
   - Panggil `POST /teams/invitations/preview` dengan `{ token }`.
   - Tampilkan detail nyata: nama tim, peran yang diberikan (`pm`/`admin`/`member`), nama pengundang, dan masa berlaku.
   - Jika user sudah menjadi anggota -> tampilkan tombol langsung `Buka Proyek` (`/projects/:teamSlug`).
   - Jika belum -> 2 tombol besar (`min-h-11`): `Terima Undangan` (`POST /teams/invitations/accept`, lalu `teamsState.invalidate()` dan navigasi ke `/projects/:teamSlug`) dan `Tolak` (`POST /teams/invitations/reject`, lalu ke `/home`).

### Desain Mobile-First
- Kartu tunggal terpusat (`max-w-md mx-auto px-4 py-12`) dengan hierarki jelas: Avatar/inisial tim, judul undangan, badge peran, dan 2 tombol aksi vertikal di mobile (`flex-col-reverse sm:flex-row`).

---

## 4. Onboarding Home (`/home`)

### Alur Pengguna Existing (`OnboardingHome`)
- Memuat daftar tim user dari `teamsState` (`GET /teams`).
- Menampilkan ringkasan profil user, daftar proyek/tim yang dimiliki atau diikuti, pencarian/filter proyek (jika proyek > 4), dan tombol `Buat Proyek Baru` (`/home/new-project`).
- Klik kartu proyek -> navigasi ke `/projects/:teamSlug`.

### Desain Mobile-First
- **Mobile**:
  - Header sapaan ringkas ("Halo, {nama}") + tombol penuh `Buat Proyek Baru` (`min-h-11`).
  - Daftar proyek 1 kolom (`space-y-3`): setiap kartu proyek menampilkan inisial/avatar tim, nama proyek, badge jenis (`IT`, `Konstruksi`, `Tugas`), badge role user (`owner`/`pm`/`admin`/`member`), dan panah halus di kanan.
- **Desktop (`sm:grid-cols-2 lg:grid-cols-3`)**: Grid kartu proyek dengan jarak nyaman (`gap-4`).
- **Empty State**: Ketika user belum punya proyek, tampilkan ajakan jelas dengan tombol `Buat Proyek Pertama`.

---

## 5. Wizard Pembuatan Proyek Baru (`/home/new-project`)

### Alur Pengguna Existing (`NewProjectWizard`, 555 baris -> Dipecah 3 Langkah)
Endpoint target: `POST /teams`.
- **Langkah 1 (Identitas Proyek)**:
  - Pilih jenis proyek (`it`, `konstruksi`, `tugas`) menggunakan kartu radio besar yang mudah disentuh di mobile (`min-h-16`).
  - Input Nama Proyek (otomatis membentuk preview slug) dan Deskripsi singkat.
- **Langkah 2 (Konteks & Jadwal)**:
  - Input opsional: Perusahaan/Instansi (`company`), Area Kerja (`workArea`), Tanggal Mulai (`startDate`), Tanggal Selesai (`endDate`).
- **Langkah 3 (Integrasi Opsional & Konfirmasi)**:
  - Input opsional: URL Repository GitHub (`githubRepo`), URL Google Docs (`googleDocsUrl`).
  - Ringkasan singkat data proyek sebelum submit.

### Desain Mobile-First
- Step indicator ringkas di bagian atas (`Langkah 1 dari 3` + `Progress` bar di mobile; 3 step berlabel di `sm:`).
- Bar navigasi bawah menempel di mobile (`sticky bottom-16 md:static bg-background/95 border-t py-3`) berisi tombol `Kembali` dan `Lanjut` / `Buat Proyek` (`min-h-11`).
- Setelah sukses: panggil `teamsState.invalidate()` dan arahkan ke `/projects/${createdTeam.slug}`.

---

## 6. Pengaturan Akun & Tema (`/home/settings`)

### Alur Pengguna Existing (`SystemSettings`, 465 baris)
1. **Tab/Section Profil**: Edit `name`, `avatar` (atau preview inisial) -> `PATCH /users/me`, perbarui `authState.user`, tampilkan konfirmasi sukses.
2. **Tab/Section Tampilan**:
   - **Mode Warna (WAJIB berfungsi penuh, R-21 & R-34)**: Pilihan `Terang (Amerta Paper)`, `Gelap (Amerta Night)`, atau `Ikuti Sistem`.
   - **Nuansa Visual**: Pilihan `Default`, `Sekolah / Akademik`, `Kantor / Kerja` dengan kartu preview kecil yang langsung terlihat dampaknya.
3. **Section Sesi**: Tombol `Keluar dari Akun` (`authState.logout()` -> `/auth/login`).

### Desain Mobile-First
- Di mobile: Tabs horizontal atas (`Profil`, `Tampilan`, `Akun`) atau section bertumpuk rapi dalam `Card`.
- Di desktop (`md:`): Navigasi vertikal tipis di kiri (`w-52`) + panel konten di kanan (`max-w-2xl`).

---

## 7. Inbox Notifikasi (`/projects/inbox`)

### Alur Pengguna Existing (`InboxPage` + `inboxState`)
- Endpoint: `GET /inbox?unreadOnly=...`, `PATCH /inbox/:id/read`, `PATCH /inbox/read-all`.
- Fitur: Tabs `Semua` dan `Belum Dibaca`, tombol `Tandai Semua Dibaca` (hanya aktif saat ada unread > 0).
- Klik item notifikasi -> tandai sebagai sudah dibaca dan navigasikan ke target (proyek/issue terkait bila `teamId`/`issueId` tersedia).
- Empty state bersih saat inbox kosong.
