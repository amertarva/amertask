<div align="center">

![Amertask Logo](./apps/frontend/public/img/amertask.png)

# Amertask

### Platform Manajemen Proyek Modern untuk Tim yang Produktif

[![License](https://img.shields.io/badge/License-Proprietary-red.svg)](./LICENSE)
[![Bun](https://img.shields.io/badge/Bun-%3E%3D1.2-000000.svg)](https://bun.sh)
[![Svelte](https://img.shields.io/badge/Svelte-5-ff3e00.svg)](https://svelte.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff.svg)](https://vite.dev/)
[![ElysiaJS](https://img.shields.io/badge/ElysiaJS-1.4-10b981.svg)](https://elysiajs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6.svg)](https://www.typescriptlang.org/)

**Dikembangkan oleh Tim Amertarva - PT Amerta Learning**

[Instagram](https://www.instagram.com/amertarva/) • [Arsitektur](#-arsitektur-sistem) • [Quick Start](#-quick-start) • [Dokumentasi](#-dokumentasi)

</div>

---

## Tentang Amertask

Amertask adalah platform manajemen proyek berbahasa Indonesia yang menyatukan pengelolaan backlog, perencanaan jadwal berbasis Gantt Chart & Critical Path Method (CPM), pemantauan eksekusi, penyusunan Requirements & SRS berbantuan AI, hingga kolaborasi tim dalam satu ruang kerja terpadu.

Aplikasi ini dirancang untuk mendukung proyek IT, konstruksi, maupun tugas akademik dengan pendekatan mobile-first, arsitektur modular, dan performa ringan.

---

## Fitur Utama

### Manajemen Issue, Backlog, dan Triage
- **Issue Tracking**: CRUD issue dengan penomoran otomatis per proyek, status, prioritas, assignee, relasi parent-child, pencarian, dan filter.
- **Product & Priority Backlog**: Pemisahan backlog produk dan backlog prioritas lengkap dengan alasan prioritas dan target pengguna.
- **Triage Inbox**: Alur terima/tolak issue masuk sebelum masuk ke backlog aktif.

### Perencanaan, Gantt Chart, dan Penjadwalan CPM
- **Planning Workspace**: Manajemen item perencanaan berbasis issue maupun standalone planning beserta progres penyelesaian.
- **Gantt Chart Interaktif**: Header kalender 2-tier, mode zoom (Hari, Minggu, Bulan), penanda akhir pekan, garis Hari Ini, garis ketergantungan SVG, kartu detail cepat, dan ekspor PNG.
- **Dependency Graph & CPM**: Visualisasi relasi tugas menggunakan `@xyflow/svelte` serta kalkulasi otomatis Critical Path Method (Kahn topological sort + early/late schedule + slack).

### Eksekusi & Analitik
- **Execution Monitoring**: Pelacakan progres tugas aktif, status terhambat (blocked), dan catatan perkembangan.
- **Analitik & Kontribusi**: Grafik distribusi status/prioritas menggunakan `chart.js`, kartu beban kerja kontributor, dan Contribution Heatmap bergaya GitHub.

### Requirements Engineering, SRS, dan Ekspor Dokumen
- **Requirements (FR & NFR)**: Pengelolaan kebutuhan fungsional dan non-fungsional terstruktur.
- **Dokumen SRS**: Penyusunan spesifikasi perangkat lunak berbasis proyek.
- **AI Assistant**: Generasi draf requirements dan SRS menggunakan OpenRouter API dengan dukungan fallback multi-model.
- **Export Google Docs**: Ekspor Planning, Backlog, Execution, Requirements, dan SRS langsung ke Google Docs melalui `@googleapis/docs`.

### Kolaborasi Tim, Notifikasi, dan Tema
- **Multi-Workspace & Tim**: Isolasi proyek per team slug, manajemen anggota, peran akses, serta undangan tim.
- **Inbox Notifikasi**: Pusat notifikasi aktivitas proyek dengan penanda dibaca.
- **Sistem Tema Terpusat**: Light mode (`Amerta Paper`), Dark mode (`Amerta Night`), serta nuansa visual (`Default`, `School`, `Work`) yang dikelola dari satu sumber CSS (`apps/frontend/src/app.css`) dengan skrip anti-FOUC.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Frontend["apps/frontend (Vite 8 + Svelte 5)"]
        UI["Features & UI (shadcn-svelte)"]
        State["Runes State (*.svelte.ts)"]
        API["HTTP API Client"]
        UI --> State
        State --> API
    end

    subgraph Backend["apps/server (Bun + ElysiaJS 1.4)"]
        Guard["Auth & Team Access Plugins"]
        Routes["Feature Routes"]
        Services["Feature Services"]
        Repos["Feature Repositories"]
        Guard --> Routes --> Services --> Repos
    end

    subgraph External["Database & Integrasi"]
        DB[("Supabase PostgreSQL")]
        AI["OpenRouter AI API"]
        GDocs["Google Docs API"]
    end

    API -->|"HTTP / JSON (Proxy /api)"| Guard
    Repos --> DB
    Services --> AI
    Services --> GDocs
```

### Prinsip Arsitektur
- **Frontend (`apps/frontend`)**: SPA berbasis Vite 8 + Svelte 5 Runes dengan pemisahan komponen primitif (`src/lib/components/ui/`), komponen lintas fitur (`src/lib/components/shared/`), layout shell (`src/lib/components/layout/`), dan fitur modular (`src/features/<fitur>/{components,logic,utils}`).
- **Backend (`apps/server`)**: Layered by Feature Architecture untuk 13 domain fitur (`ai`, `analytics`, `auth`, `export`, `inbox`, `issues`, `planning`, `requirements`, `scheduling`, `srs`, `teams`, `triage`, `users`) dengan batas layer ketat `routes/` -> `services/` -> `repositories/`.

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | Svelte 5 (Runes), Vite 8, TypeScript, Tailwind CSS v4, `shadcn-svelte` (`bits-ui`, `vaul-svelte`), `@lucide/svelte` |
| **Visualisasi** | `@xyflow/svelte` (Dependency Graph), `chart.js` (Analytics), Custom Gantt Chart + `html-to-image`, `date-fns` |
| **Backend** | Bun >= 1.2, ElysiaJS 1.4 (`macro`, `resolve`, TypeBox), Stateless JWT (`jose`), Swagger UI (`/docs`) |
| **Database & Integrasi** | Supabase (PostgreSQL), OpenRouter AI, Google Docs API (`@googleapis/docs`, `google-auth-library`) |
| **Monorepo & Pengujian** | Turborepo, Bun Workspaces, `svelte-check`, TypeScript (`tsc`), `bun test`, Playwright E2E |

---

## Struktur Proyek

```text
amertask/
├── apps/
│   ├── frontend/                     # SPA Frontend (Vite 8 + Svelte 5 + Tailwind v4)
│   │   ├── e2e/                      # Playwright E2E tests
│   │   ├── public/                   # Aset statis (logo, ilustrasi, manifest)
│   │   ├── src/
│   │   │   ├── app.css               # Single source of truth variabel warna & tema
│   │   │   ├── features/             # Modul fitur (components/, logic/, utils/)
│   │   │   └── lib/
│   │   │       ├── api/              # HTTP client & modul endpoint API
│   │   │       ├── components/       # ui/ (shadcn-svelte), shared/, layout/
│   │   │       ├── router/           # History API SPA router
│   │   │       └── state/            # Global runes state (*.svelte.ts)
│   │   ├── playwright.config.ts
│   │   ├── vercel.json               # SPA rewrite rules
│   │   └── vite.config.ts            # Dev server (:3001) + proxy /api
│   │
│   └── server/                       # Backend API (Bun + ElysiaJS 1.4)
│       ├── api/index.ts              # Adapter Vercel serverless
│       ├── src/
│       │   ├── app.ts                # Komposisi Elysia app (CORS, Swagger, health, routes)
│       │   ├── index.ts              # Entrypoint server Bun
│       │   ├── features/             # 13 fitur (routes/, services/, repositories/, models/)
│       │   └── shared/               # clients/, errors/, integrations/google-docs/, plugins/
│       ├── test/                     # Unit tests (auth plugin, scheduling CPM engine)
│       └── .env.example
│
├── packages/                         # Paket bersama workspace
├── turbo.json                        # Konfigurasi pipeline Turborepo
├── package.json                      # Root scripts & workspaces
├── LICENSE                           # Lisensi Proprietary (EN & ID)
└── README.md
```

---

## Quick Start

### Prasyarat
- **Bun** >= 1.2 (`https://bun.sh`)
- **Node.js** >= 18
- Proyek **Supabase** (PostgreSQL)
- Opsional: **OpenRouter API Key** (untuk fitur AI) dan **Google Service Account** (untuk ekspor Google Docs)

### 1. Instalasi Dependensi

```bash
git clone <repository-url>
cd amertask
bun install
```

### 2. Konfigurasi Environment

Salin contoh environment backend dan isi kredensial Anda:

```bash
cp apps/server/.env.example apps/server/.env
```

Pastikan variabel penting di `apps/server/.env` telah diisi:
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET` (minimal 32 karakter)
- `FRONTEND_URL=http://localhost:3001` (untuk development lokal; pisahkan dengan koma jika lebih dari satu origin)
- `PORT=3000` (agar sesuai dengan target proxy default Vite di `apps/frontend/vite.config.ts`)

Jika backend berjalan pada port atau host lain, buat `apps/frontend/.env.local`:

```env
VITE_BACKEND_TARGET=http://localhost:3000
# Untuk production / pemanggilan langsung tanpa proxy Vite:
# VITE_API_URL=https://api.domain-anda.com
```

### 3. Menjalankan Server Development

Anda dapat menjalankan seluruh workspace sekaligus dari root:

```bash
bun run dev
```

Atau jalankan secara terpisah pada dua terminal:

```bash
# Terminal 1 - Backend API (http://localhost:3000)
cd apps/server
bun run dev

# Terminal 2 - Frontend SPA (http://localhost:3001)
cd apps/frontend
bun run dev
```

### Akses Lokal
- **Frontend App**: `http://localhost:3001`
- **Backend API**: `http://localhost:3000`
- **Swagger API Docs**: `http://localhost:3000/docs`

---

## Perintah Utama

```bash
# Root Monorepo
bun run dev           # Menjalankan semua aplikasi dalam mode development
bun run build         # Build production melalui Turborepo
bun run check-types   # Typecheck seluruh workspace (svelte-check + tsc)
bun run format        # Format kode (*.ts, *.svelte, *.md) dengan Prettier

# Frontend (cd apps/frontend)
bun run check         # svelte-check + tsc tsconfig.node.json
bun run build         # Build bundle produksi ke apps/frontend/dist/
bun run test:e2e      # Menjalankan pengujian Playwright E2E

# Backend (cd apps/server)
bun run typecheck     # TypeScript strict check (tsc --noEmit)
bun test              # Menjalankan unit test backend
```

---

## Dokumentasi

- **[Frontend README](./apps/frontend/README.md)** - Struktur folder dan perintah utama `apps/frontend`
- **[Server README](./apps/server/README.md)** - Arsitektur Layered by Feature dan aturan layer `apps/server`
- **[LICENSE](./LICENSE)** - Perjanjian Lisensi Perangkat Lunak Proprietary (Bahasa Inggris & Indonesia)

---

## Lisensi & Keamanan

Amertask adalah perangkat lunak proprietary yang dilindungi hak cipta.

- **Hak Cipta**: © 2026 Amertarva - PT Amerta Learning
- **Lisensi**: Proprietary Software License (All Rights Reserved)
- **Detail Lengkap**: Lihat [LICENSE](./LICENSE)

### Pelaporan Keamanan & Kontak
- **Keamanan**: `security@amertarva.com`
- **Penjualan / Enterprise**: `sales@amertarva.com`
- **Dukungan Teknis**: `support@amertarva.com`
- **Instagram**: [@amertarva](https://www.instagram.com/amertarva/)

---

<div align="center">

**Tim Amertarva • PT Amerta Learning • Indonesia**

© 2026 Amertarva - PT Amerta Learning. All Rights Reserved.

</div>
