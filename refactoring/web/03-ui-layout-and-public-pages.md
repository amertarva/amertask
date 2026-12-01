# 03. Migrasi UI Primitives, Layout Shell, dan Halaman Publik/Onboarding

Dokumen ini memandu migrasi komponen dasar (`ui/`, `layout/`, `themes/`) serta halaman di luar workflow proyek (`landing`, `auth`, `onboarding`, `join`, `inbox`) ke Svelte 5 dengan pola `$props`, `{@render}` snippets, dan `svelte/transition`.

---

## 1. Pola Konversi React ke Svelte 5 (Acuan Context7)

Gunakan konvensi seragam berikut di seluruh komponen:

| Pola React (`apps/web`) | Pola Svelte 5 (`apps/frontend`) |
| --- | --- |
| `interface FooProps` di `src/types/components/FooProps.ts` | `interface Props { ... }` langsung di `<script lang="ts">` + `let { ... }: Props = $props();` |
| `children: ReactNode` | `children?: Snippet` + `{@render children?.()}` |
| `useState(x)` | `let x = $state(...)` |
| `useMemo(() => ..., [a])` | `let y = $derived(...)` atau `$derived.by(() => ...)` |
| `useEffect(() => ..., [a])` | `$effect(() => { ... })` (hanya untuk sinkronisasi eksternal/DOM, bukan derived state) |
| `onClick`, `onChange`, `className`, `htmlFor` | `onclick`, `onchange`, `class`, `for` |
| `framer-motion` / `motion` (`<motion.div>`) | `transition:fade`, `transition:fly`, `transition:scale` dari `svelte/transition` atau CSS `transition-*` |
| `next/image` (`<Image />`) | Tag `<img>` standar dengan `width`, `height`, dan `loading="lazy"` |
| `next/link` (`<Link />`) | `import Link from "@/lib/router/Link.svelte"` |
| `lucide-react` | `import { Plus, Trash2 } from "@lucide/svelte"` |

---

## 2. UI Primitives (`src/lib/components/ui/`)

Pindahkan 15 komponen dari `apps/web/src/components/ui/` + `GoogleDocsUrlModal.tsx` (dari `components/modals/`, karena dipakai lintas fitur oleh `backlog`, `planning`, `execution`, `requirements`, `srs`).

### Daftar Komponen & Catatan Migrasi
- **Sederhana (<80 baris)**: `Avatar.svelte`, `Badge.svelte`, `Button.svelte`, `EmptyState.svelte`, `Input.svelte`, `Select.svelte`, `Separator.svelte`, `Skeleton.svelte`, `Textarea.svelte`, `Tooltip.svelte`.
  - Teruskan atribut HTML standar menggunakan rest props (`...rest`), contoh: `let { variant = "primary", class: className = "", children, ...rest }: Props = $props();`.
  - Gunakan helper `cn(...)` dari `src/lib/utils/cn.ts`.
  - Pastikan semua tombol dan elemen interaktif mempertahankan focus indicator yang jelas (`focus-visible:ring-2`) dan ukuran tap target mobile yang nyaman (`ANTISLOP-ID.md` R-03 & R-32).
- **Interaktif (perlu aksesibilitas keyboard)**:
  - `Modal.svelte` (118 baris): Gunakan `<svelte:window onkeydown={handleKeydown} />` untuk menutup modal dengan `Escape`, kunci scroll body saat terbuka, dan animasi `transition:fade` / `transition:scale`.
  - `Dropdown.svelte` (224 baris): Pastikan bisa dibuka/ditutup dengan keyboard dan klik di luar elemen (`clickOutside` via `{@attach}` atau listener dokumen).
  - `Calendar.svelte` (414 baris): Ekstrak helper kalkulasi tanggal murni (`buildMonthGrid`, `isSameDay`, `isInRange`) ke fungsi lokal atau file utilitas kecil agar markup `.svelte` tetap ringkas dan mudah dirawat.
- **Khusus Aplikasi**:
  - `AppLoader.svelte` (103 baris): Ganti animasi `framer-motion` dengan CSS keyframes / `svelte/transition`.
  - `ExportToDocsButton.svelte` (135 baris) & `GoogleDocsUrlModal.svelte` (219 baris): Hubungkan langsung ke `exportApi` dari `src/lib/api/export.api.ts`.

---

## 3. Layout Shell & Tema (`src/lib/components/layout/`)

### Masalah Lama
- `app/home/layout.tsx` (71 baris) dan `app/projects/layout.tsx` (71 baris) mengulang pola `AuthGate` + ornamen tema + sidebar wrapper.
- Komponen tema tersebar di `components/themes/` (3 file), `components/layout/ThemeToggle.tsx`, dan `components/settings/`.

### Struktur Baru
- `AuthGate.svelte`: Memantau `authState.status`. Saat `"loading"` tampilkan `AppLoader`; saat `"unauthenticated"` panggil `navigate("/auth/login", { replace: true })`; saat `"authenticated"` render `{@render children()}`.
- `HomeShell.svelte`: Bungkus halaman `/home/*` dengan `AuthGate`, `OnboardingSidebar`, dan ornamen tema aktif (`SchoolOrnaments` / `WorkOrnaments`).
- `ProjectShell.svelte`: Bungkus halaman `/projects/*` dengan `AuthGate`, `Sidebar` (menampilkan daftar tim dari `teamsState` dan badge unread dari `inboxState`), serta ornamen tema aktif.
- `Navbar.svelte`: Navbar halaman publik `/` dengan `Link.svelte` dan menu mobile responsif.
- `ThemeToggle.svelte`: Terhubung langsung ke `themeState` (`src/lib/state/theme.svelte.ts`) tanpa `ThemeProvider.tsx`.

---

## 4. Halaman Publik, Auth, Onboarding, Join, dan Inbox

### 4.1. `src/features/landing/` (Route `/`)
- Sumber lama: `components/home/*` (13 file, 1.615 baris).
- **Hapus**: `Benefit.tsx` (file kosong 0 byte) dan seluruh import `framer-motion` / `motion`.
- **Pecah `MobileDashboardPreview.tsx` (551 baris)**: Pisahkan data preview statis ke file `preview-data.ts` atau pecah per tab preview agar komponen utama <250 baris.
- **Audit `ANTISLOP-ID.md` saat migrasi**:
  - Pastikan tidak ada animasi berlebihan (`Fade Up + Floating + Scale + Bounce` bersamaan); gunakan transisi ringan dan terarah (R-19).
  - Pastikan tidak ada link navbar mati (R-24) dan tidak ada overflow horizontal di mobile (R-03).
  - Ganti 6 pemakaian `next/image` ke `<img>` standar yang menunjuk ke `public/img/...` dan `public/partnership/...`.

### 4.2. `src/features/auth/` (Route `/auth/login`, `/auth/register`)
- Sumber lama: `components/auth/LoginForm.tsx` (294 baris), `RegisterForm.tsx` (279 baris), `app/auth/{login,register}/page.tsx`.
- Gabungkan wrapper `page.tsx` tipis langsung menjadi `LoginPage.svelte` dan `RegisterPage.svelte`.
- Gunakan `authState.login()` dan `authState.register()`, lalu redirect ke `/home` (atau `redirect` query param jika user datang dari link undangan `/join/:teamSlug`).
- Tampilkan state loading pada tombol submit dan pesan error validasi/API yang jelas.

### 4.3. `src/features/onboarding/` (Route `/home`, `/home/new-project`, `/home/settings`)
- **`OnboardingHomePage.svelte`** (dari `OnboardingHome.tsx`, 487 baris):
  - Ambil daftar tim dari `teamsState` (singleton reactive state, menghilangkan race condition setelah login).
  - Pisahkan kartu proyek (`ProjectCard.svelte`) agar `OnboardingHomePage.svelte` turun di bawah 250 baris.
  - Wajib punya empty state (ketika user belum punya proyek), loading state, dan error state (`ANTISLOP-ID.md` R-27).
- **`NewProjectPage.svelte`** (dari `NewProjectWizard.tsx`, 555 baris):
  - Pecah wizard menjadi sub-komponen per langkah (mis. `ProjectTypeStep.svelte`, `ProjectDetailsStep.svelte`, `ProjectTimelineStep.svelte`) + `StepIndicator.svelte`.
  - Panggil `teamsState.invalidate()` setelah tim berhasil dibuat sebelum navigasi ke `/projects/${slug}`.
- **`UserSettingsPage.svelte`** (dari `components/settings/SystemSettings.tsx` 465 baris + `ThemeSettings.tsx` + `ColorThemePicker.tsx` + `VisualThemePicker.tsx`):
  - Satukan di `src/features/onboarding/settings/` atau langsung di `src/features/onboarding/`.
  - Catatan penting: `ColorTheme` saat ini hanya punya 1 nilai (`"amerta-night"`). Evaluasi apakah `ColorThemePicker` (103 baris) masih perlu dipertahankan atau cukup disederhanakan di dalam `ThemeSettings.svelte`.

### 4.4. `src/features/join/` (Route `/join/:teamSlug`)
- Sumber lama: `app/join/[teamSlug]/page.tsx`, `components/dashboard/team/join/JoinTeamInviteAlert.tsx` (342 baris).
- Baca `?token=...` dari `router.searchParams.get("token")`.
- Hapus aset tersesat `components/dashboard/team/join/image.png`.

### 4.5. `src/features/inbox/` (Route `/projects/inbox`)
- Sumber lama: `app/projects/inbox/page.tsx` + `hooks/useInbox.ts`.
- Hubungkan langsung ke `inboxState` (`src/lib/state/inbox.svelte.ts`) untuk daftar notifikasi, filter unread, `markAsRead`, dan `markAllAsRead`.
