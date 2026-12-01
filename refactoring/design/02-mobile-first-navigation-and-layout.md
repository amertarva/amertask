# 02. Arsitektur Layout & Navigasi Mobile-First

Dokumen ini mendefinisikan pola layout inti yang wajib dipakai di seluruh halaman `apps/frontend`. Setiap tampilan dirancang mulai dari viewport **375px (mobile)** terlebih dahulu, lalu diperkaya secara progresif untuk **tablet (`md: 768px`)** dan **desktop (`lg: 1024px+`)**.

---

## 1. Skala Breakpoint & Container

| Viewport | Kelas Tailwind | Prinsip Layout |
| --- | --- | --- |
| Mobile (default) | `< 640px` (uji utama di `375px` & `390px`) | 1 kolom, padding `px-4`, bottom nav + bottom drawer, tap target minimum `44px` (`min-h-11`), nol horizontal scroll halaman |
| Tablet | `md:` (`>= 768px`) | Sidebar collapsible muncul, `Drawer` berubah menjadi `Dialog`, grid 2 kolom, tabel mulai aktif |
| Desktop | `lg:` (`>= 1024px`) & `xl:` (`>= 1280px`) | Sidebar terbuka default (`240px`), konten dibatasi `max-w-7xl` untuk keterbacaan (kecuali kanvas penuh seperti Graph & Gantt) |

---

## 2. Shell Navigasi Proyek (`ProjectShell.svelte`)

Amertask memiliki **12 halaman proyek** di bawah `/projects/:teamSlug/*`. Menyembunyikan semuanya di balik ikon hamburger kecil membuat navigasi mobile lambat. Solusinya adalah kombinasi **Sticky Top Bar + Bottom Nav 5 Slot + Menu Drawer**.

### 2.1. Tampilan Mobile (`< 768px`)
1. **Sticky Top Bar (`h-14`, `sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs`)**:
   - Kiri: Dropdown **Project Switcher** (menampilkan nama tim aktif + tombol pindah tim atau kembali ke `/home`).
   - Kanan: Tombol **Inbox** (dengan dot/angka unread dari `inboxState`) dan tombol **Theme Toggle** (Light/Dark).
2. **Area Konten Utama**:
   - Padding `px-4 pt-4 pb-24` (ruang bawah `pb-24` wajib agar konten terakhir tidak tertutup bottom navigation).
3. **Fixed Bottom Navigation (`md:hidden fixed inset-x-0 bottom-0 z-40 h-16 border-t bg-card pb-[env(safe-area-inset-bottom)]`)**:
   - 5 tombol dengan tinggi tap target penuh (`min-h-11`), ikon `size-5` + label singkat `text-[11px] font-medium`:
     1. `Ringkasan` -> `/projects/:teamSlug`
     2. `Backlog` -> `/projects/:teamSlug/backlog`
     3. `Planning` -> `/projects/:teamSlug/planning`
     4. `Board` -> `/projects/:teamSlug/issues`
     5. `Lainnya` -> membuka `Drawer` bawah berisi seluruh 12 modul yang dikelompokkan rapi:
        - **Perencanaan**: Backlog, Planning, Task Graph & Gantt, Requirements, SRS Document
        - **Pengerjaan**: Active Board, Execution, Triage
        - **Monitoring**: Analytics, Tim & Anggota
        - **Konfigurasi**: Project Settings, Kembali ke Daftar Proyek (`/home`)

### 2.2. Tampilan Desktop (`>= 768px`)
Menggunakan komponen **`Sidebar` dari `shadcn-svelte`** (`Sidebar.Provider` + `Sidebar.Root` + `Sidebar.Trigger`):
- Sidebar kiri tetap (`w-60` saat terbuka, `w-16` saat collapsed dengan `Tooltip` label).
- Header sidebar: Project Switcher dropdown + tombol kembali ke `/home`.
- Isi sidebar dibagi menjadi 4 grup bersih (sama seperti struktur mental pengguna di `apps/web`, dengan label singkat & jelas):
  1. Tanpa header grup: `Ringkasan` (`/projects/:teamSlug`)
  2. `Perencanaan`: Backlog, Planning, Graph & Gantt, Requirements, SRS
  3. `Pengerjaan`: Active Board, Execution, Triage
  4. `Monitoring & Tim`: Analytics, Tim & Anggota, Project Settings
- Footer sidebar: Ringkasan profil user + tombol Theme Toggle + link Pengaturan Akun (`/home/settings`).
- Top bar desktop (`h-14 border-b px-6`): `Sidebar.Trigger`, breadcrumb singkat (`Nama Proyek / Nama Halaman`), dan tombol Inbox.
- Bottom navigation disembunyikan (`md:hidden`).

---

## 3. Shell Workspace / Onboarding (`HomeShell.svelte`)

Untuk halaman `/home`, `/home/new-project`, dan `/home/settings`:
- **Mobile (`< 768px`)**: Top bar menampilkan logo Amertask + tombol Theme Toggle; bottom navigation ringkas 4 slot (`Proyek`, `Buat Baru`, `Inbox`, `Pengaturan`).
- **Desktop (`>= 768px`)**: Sidebar kiri `OnboardingSidebar` (`Proyek Saya`, `Buat Proyek`, `Inbox`, `Pengaturan Akun`, `Keluar`) + area konten utama `max-w-6xl mx-auto px-6 py-8`.

---

## 4. Pola `ResponsiveDialog.svelte` (Drawer di Mobile, Dialog di Desktop)

Mengacu langsung pada dokumentasi Context7 `shadcn-svelte` (`MediaQuery` dari `svelte/reactivity` + `Dialog` + `Drawer`):

```svelte
<script lang="ts">
  import type { Snippet } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import * as Drawer from "$lib/components/ui/drawer/index.js";

  interface Props {
    open: boolean;
    title: string;
    description?: string;
    class?: string;
    children: Snippet;
    footer?: Snippet;
  }

  let { open = $bindable(), title, description, class: className = "", children, footer }: Props = $props();
  const isDesktop = new MediaQuery("(min-width: 768px)");
</script>
```

**Aturan pakai**:
- **Seluruh form modal** (`BacklogModal`, `PlanningModal`, `ExecutionModal`, `ExecutionBlockedModal`, `PromoteConfirmModal`, `InviteMemberModal`, `AiGenerateModal`, `GoogleDocsUrlModal`) **WAJIB** menggunakan `ResponsiveDialog.svelte`.
- Di mobile (`< 768px`), modal muncul sebagai **bottom drawer** (`max-h-[90dvh]`) dengan konten `overflow-y-auto` dan tombol aksi utama (`Simpan` / `Konfirmasi`) menempel di footer (`min-h-11 w-full`).
- Di desktop (`>= 768px`), muncul sebagai `Dialog` terpusat (`sm:max-w-lg` atau `sm:max-w-2xl` untuk form detail).
- Tombol `Escape` dan klik backdrop selalu menutup dialog/drawer secara otomatis lewat `bits-ui` / `vaul-svelte`.

---

## 5. Pola Transformasi Data: Card List (Mobile) -> Table (Desktop)

Halaman berbasis daftar data (`Backlog`, `Planning`, `Execution`, `Requirements`, `Team Directory`) **dilarang memaksa tabel 6 sampai 8 kolom di layar 375px**.

Gunakan pola dua representasi terpadu:
1. **Mobile (`md:hidden`)**: Daftar kartu vertikal (`space-y-3`). Setiap kartu menampilkan maksimal 4 informasi penting agar mudah dipindai dengan ibu jari:
   - Baris 1: Kode/Nomor (`#12`, `FR-01`) + Badge Status/Prioritas + tombol menu aksi (`MoreHorizontal`, tap target `44x44px`).
   - Baris 2: Judul (`text-sm font-semibold line-clamp-2`).
   - Baris 3: Metadata ringkas (Assignee avatar kecil + tanggal target / estimasi jam).
   - Tap kartu membuka detail/edit di `ResponsiveDialog`.
2. **Desktop (`hidden md:block`)**: Komponen `Table` dari `shadcn-svelte` di dalam container `rounded-lg border bg-card overflow-x-auto` dengan header rapi, kolom angka `tabular-nums`, dan hover highlight halus.

---

## 6. Pola Page Header & Filter Toolbar

Setiap halaman dashboard memakai komponen bersama `PageHeader.svelte` agar konsisten:
- **Mobile**:
  - Judul halaman + deskripsi 1 baris singkat.
  - Tombol aksi utama full-width atau sejajar 2 tombol (`min-h-11`), misalnya `+ Tambah Backlog` dan tombol ikon `Export Google Docs`.
  - Bar pencarian full-width (`h-11`) + baris filter horizontal scrollable (`flex gap-2 overflow-x-auto pb-1`) atau tombol `Filter` yang membuka bottom Drawer jika filter > 3 parameter.
- **Desktop (`md:`)**:
  - Header 1 baris: Judul di kiri, tombol aksi + `ExportToDocsButton` di kanan.
  - Filter toolbar 1 baris: Input search (`w-64`) + Select filter (Status, Prioritas, Assignee) + tombol Reset filter saat ada filter aktif.

---

## 7. Standar Tiga State Data (R-27)

Buat satu komponen kecil `DataStateGuard.svelte` (atau pola eksplisit di setiap page) yang menjamin:
1. **Loading**: `Skeleton` yang bentuknya menyerupai kartu/tabel asli (bukan spinner kosong di layar putih).
2. **Error**: `Alert` variant `destructive` dengan pesan dari `ApiError.message` + tombol `Coba Lagi` (`min-h-11`).
3. **Empty**: `EmptyState` dengan 1 ikon fungsional (`size-10 text-muted-foreground`), judul spesifik ("Belum ada item di Backlog"), penjelasan 1 kalimat, dan tombol CTA langsung ("Tambah Backlog Pertama").
