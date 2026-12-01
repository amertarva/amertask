# 01. Design System, Token Tailwind v4, dan Setup `shadcn-svelte`

Dokumen ini mendefinisikan sistem desain **Amerta** (Light & Dark mode penuh) berbasis dokumentasi resmi **shadcn-svelte** (Context7 `/llmstxt/shadcn-svelte_llms_txt`) untuk Vite 8 + Svelte 5 + Tailwind CSS v4 + `@lucide/svelte`.

---

## 1. Setup Resmi `shadcn-svelte` pada Vite + Svelte 5

Mengacu dokumentasi resmi Context7 `shadcn-svelte` (bagian Vite installation):

### 1.1. Path Alias (`$lib` dan `@`)
`shadcn-svelte` CLI mengimpor komponen dan helper dari `$lib/...`. Wajib konfigurasikan alias di tiga file berikut sebelum menjalankan `init`:

- **`apps/frontend/vite.config.ts`**:
  ```ts
  resolve: {
    alias: {
      $lib: resolve(__dirname, "src/lib"),
      "@": resolve(__dirname, "src"),
    },
  }
  ```
- **`apps/frontend/tsconfig.json`** dan **`apps/frontend/tsconfig.app.json`**:
  ```json
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "$lib": ["./src/lib"],
      "$lib/*": ["./src/lib/*"],
      "@/*": ["./src/*"]
    }
  }
  ```

### 1.2. Inisialisasi & Paket Komponen yang Dipasang
Jalankan di `apps/frontend`:
```bash
bun x shadcn-svelte@latest init
```
Pasang hanya komponen yang benar-benar dibutuhkan Amertask (`docs/ponytail.md`, jangan pasang komponen yang tidak dipakai):
```bash
bun x shadcn-svelte@latest add button input textarea label badge avatar card separator skeleton dialog drawer sheet dropdown-menu select tabs tooltip table popover sidebar alert progress
```
Tambahkan library ikon & notifikasi ringan jika dibutuhkan:
- `@lucide/svelte` (ikon standar di seluruh UI).
- `svelte-sonner` (opsional menggantikan `sweetalert2` untuk toast non-blocking; konfirmasi destruktif tetap pakai `Dialog`/`Drawer`).

---

## 2. Identitas Warna Amerta (Light & Dark Mode Lolos WCAG AA)

Alasan pilihan desain (R-31): Amertask mempertahankan identitas khas **Forest Charcoal + Sage + Warm Gold** agar berbeda dari template biru-ungu generik AI, dengan dua mode yang berfungsi setara:
- **Dark Mode (`Amerta Night`, class `.dark`)**: Nyaman untuk sesi kerja panjang pengembang/PM di ruang redup.
- **Light Mode (`Amerta Paper`, default `:root`)**: Permukaan kertas hangat bernuansa sage sangat halus (`#F6F8F7`), ideal untuk penggunaan mobile di luar ruangan atau ruang terang (proyek konstruksi/lapangan & mahasiswa).

### Tabel Palet & Verifikasi Kontras WCAG AA

| Peran Token | Light Mode (`Amerta Paper`) | Dark Mode (`Amerta Night`) | Kontras Teks Utama |
| --- | --- | --- | --- |
| `--background` | `#F6F8F7` (`hsl(150 14% 97%)`) | `#151A18` (`hsl(156 11% 9%)`) | Dasar halaman |
| `--foreground` | `#16201C` (`hsl(156 19% 11%)`) | `#E8EDEA` (`hsl(144 12% 92%)`) | >13:1 (AAA) |
| `--card` | `#FFFFFF` (`hsl(0 0% 100%)`) | `#1D2421` (`hsl(154 11% 13%)`) | Permukaan kartu |
| `--muted` | `#EBF0ED` (`hsl(144 14% 93%)`) | `#242D29` (`hsl(153 11% 16%)`) | Permukaan sekunder |
| `--muted-foreground` | `#4C5D56` (`hsl(155 10% 33%)`) | `#9EACA6` (`hsl(154 9% 65%)`) | >6.3:1 (AA) |
| `--primary` (Sage) | `#2B5B4B` (`hsl(160 36% 26%)`) | `#88A99B` (`hsl(155 16% 60%)`) | Aksi utama |
| `--primary-foreground` | `#F6F8F7` (`hsl(150 14% 97%)`) | `#111614` (`hsl(156 13% 8%)`) | >7.2:1 (AAA) |
| `--accent` (Warm Gold) | `#EBC347` (`hsl(45 80% 60%)`) | `#F4D35E` (`hsl(47 87% 66%)`) | Aksen fokus / CTA penting |
| `--accent-foreground` | `#16201C` (`hsl(156 19% 11%)`) | `#16201C` (`hsl(156 19% 11%)`) | >10.4:1 (AAA) |
| `--destructive` | `#C53030` (`hsl(0 61% 48%)`) | `#EF5350` (`hsl(1 83% 63%)`) | Aksi hapus / error |
| `--border` | `#D7E0DC` (`hsl(153 13% 86%)`) | `#2B3531` (`hsl(156 10% 19%)`) | Garis pemisah tajam |

**Aturan Keras Warna**:
1. Teks di atas `--accent` (Warm Gold `#F4D35E` / `#EBC347`) **WAJIB** menggunakan `--accent-foreground` gelap (`#16201C`), dilarang memakai putih.
2. Batasi warna aktif per layar: 2 warna inti (Forest Neutral + Sage) + 1 aksen (Warm Gold). Warna status (`todo`, `in_progress`, `in_review`, `done`, `bug`, `urgent`) hanya muncul sebagai badge/indikator semantik, bukan latar besar (R-29).

---

## 3. Konfigurasi `src/app.css` (Tailwind v4 + `@theme inline`)

Mengikuti format resmi `shadcn-svelte` untuk Tailwind v4:

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.5rem;
  --background: hsl(150 14% 97%);
  --foreground: hsl(156 19% 11%);
  --card: hsl(0 0% 100%);
  --card-foreground: hsl(156 19% 11%);
  --popover: hsl(0 0% 100%);
  --popover-foreground: hsl(156 19% 11%);
  --primary: hsl(160 36% 26%);
  --primary-foreground: hsl(150 14% 97%);
  --secondary: hsl(144 14% 92%);
  --secondary-foreground: hsl(156 19% 11%);
  --muted: hsl(144 14% 93%);
  --muted-foreground: hsl(155 10% 33%);
  --accent: hsl(45 80% 60%);
  --accent-foreground: hsl(156 19% 11%);
  --destructive: hsl(0 61% 48%);
  --destructive-foreground: hsl(0 0% 98%);
  --border: hsl(153 13% 86%);
  --input: hsl(153 13% 84%);
  --ring: hsl(160 36% 26%);

  --sidebar: hsl(148 15% 95%);
  --sidebar-foreground: hsl(156 19% 16%);
  --sidebar-primary: hsl(160 36% 26%);
  --sidebar-primary-foreground: hsl(150 14% 97%);
  --sidebar-accent: hsl(146 14% 89%);
  --sidebar-accent-foreground: hsl(156 19% 11%);
  --sidebar-border: hsl(153 13% 86%);
  --sidebar-ring: hsl(160 36% 26%);

  --status-backlog: hsl(200 10% 42%);
  --status-todo: hsl(205 14% 46%);
  --status-in-progress: hsl(38 85% 42%);
  --status-in-review: hsl(160 36% 34%);
  --status-done: hsl(142 62% 32%);
  --status-cancelled: hsl(0 0% 46%);

  --priority-urgent: hsl(0 72% 48%);
  --priority-high: hsl(24 88% 45%);
  --priority-medium: hsl(38 85% 42%);
  --priority-low: hsl(155 24% 40%);
}

.dark {
  --background: hsl(156 11% 9%);
  --foreground: hsl(144 12% 92%);
  --card: hsl(154 11% 13%);
  --card-foreground: hsl(144 12% 92%);
  --popover: hsl(154 11% 13%);
  --popover-foreground: hsl(144 12% 92%);
  --primary: hsl(155 16% 60%);
  --primary-foreground: hsl(156 13% 8%);
  --secondary: hsl(153 11% 18%);
  --secondary-foreground: hsl(144 12% 92%);
  --muted: hsl(153 11% 16%);
  --muted-foreground: hsl(154 9% 65%);
  --accent: hsl(47 87% 66%);
  --accent-foreground: hsl(156 19% 11%);
  --destructive: hsl(1 83% 63%);
  --destructive-foreground: hsl(156 19% 11%);
  --border: hsl(156 10% 19%);
  --input: hsl(156 10% 22%);
  --ring: hsl(155 16% 60%);

  --sidebar: hsl(156 12% 8%);
  --sidebar-foreground: hsl(144 12% 86%);
  --sidebar-primary: hsl(155 16% 60%);
  --sidebar-primary-foreground: hsl(156 13% 8%);
  --sidebar-accent: hsl(153 11% 16%);
  --sidebar-accent-foreground: hsl(144 12% 92%);
  --sidebar-border: hsl(156 10% 18%);
  --sidebar-ring: hsl(155 16% 60%);

  --status-backlog: hsl(200 10% 56%);
  --status-todo: hsl(205 14% 62%);
  --status-in-progress: hsl(45 78% 64%);
  --status-in-review: hsl(158 26% 58%);
  --status-done: hsl(142 65% 50%);
  --status-cancelled: hsl(0 0% 58%);

  --priority-urgent: hsl(0 84% 64%);
  --priority-high: hsl(25 92% 58%);
  --priority-medium: hsl(45 78% 64%);
  --priority-low: hsl(155 28% 58%);
}

@theme inline {
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground antialiased;
    font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  }
}
```

---

## 4. Tipografi, Radius, Elevation, dan Ikonografi

### Tipografi (`Plus Jakarta Sans`)
Alasan (R-06 & R-31): `Plus Jakarta Sans` sudah menjadi karakter brand Amertask, memiliki keterbacaan angka dan huruf geometris yang tajam pada tabel maupun layar mobile kecil.
- **Page Title**: `text-xl font-bold tracking-tight sm:text-2xl` (mobile ringkas agar konten utama langsung terlihat di layar 375px).
- **Section Heading**: `text-base font-semibold sm:text-lg`.
- **Body / Table Cell**: `text-sm leading-relaxed` (minimum `14px` untuk teks utama, hindari `text-[10px]` kecuali label metadata non-kritis yang tetap kontras).
- **Angka & Kode Issue (`#42`, `FR-01`, `12j`)**: Gunakan kelas `tabular-nums` agar kolom angka sejajar rapi; jangan memakai font monospace besar untuk heading (R-06).

### Radius & Elevation (R-11, R-12, R-13)
- **Tombol & Input**: `rounded-md` (`6px`).
- **Card & Dialog/Popover**: `rounded-lg` (`8px`) sampai `rounded-xl` (`12px`). Dilarang `rounded-[2rem]` atau pil untuk card.
- **Badge Status**: `rounded-md` (`6px`) dengan background tint halus (`10%` opacity) + teks kontras tinggi, bukan kapsul glow.
- **Elevation**: Gunakan perbedaan permukaan (`--background` vs `--card`) + `border border-border` sebagai hirarki utama; shadow tipis (`shadow-xs` / `shadow-sm`) hanya untuk elemen mengambang (`Popover`, `Dropdown`, `Dialog`, `BottomNav`).

### Ikonografi (`@lucide/svelte`, R-04)
- Ukuran standar: `size-4` (`16px`) di tombol/navigasi/badge, `size-5` (`20px`) di bottom nav mobile dan empty state header.
- `strokeWidth={1.75}` secara konsisten agar garis ikon rapi di layar Retina maupun non-Retina.
- Setiap ikon harus fungsional sesuai objeknya (`Inbox`, `ListTodo`, `CalendarRange`, `Play`, `Kanban`, `Network`, `FileCheck`, `FileText`, `BarChart3`, `Users`, `Settings`). Dilarang memakai `Sparkles`, `Wand`, `Flame`, atau `Star` sebagai hiasan kartu.

### Visual Theme (`default`, `school`, `work`)
Amertask memiliki pilihan `visualTheme` di pengaturan user. Pada redesign ini, pertahankan fitur tersebut sebagai **aksen halus pada sidebar/header** (bukan ornamen berat yang memenuhi layar mobile), dan pastikan keduanya tampil bersih di **Light Mode maupun Dark Mode** (R-34).
