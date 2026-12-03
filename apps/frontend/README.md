# Amertask Frontend

SPA frontend untuk Amertask dibangun dengan Vite 8, Svelte 5, Tailwind CSS v4, dan `shadcn-svelte`.

## Struktur Folder

- `src/app.css`: Single source of truth untuk seluruh variabel warna Light (`Amerta Paper`), Dark (`Amerta Night`), status, heatmap, chart, dan XYFlow.
- `src/lib/api/`: Klien HTTP dan modul endpoint API terpadu.
- `src/lib/state/`: Global reactive state berbasis Svelte 5 runes (`*.svelte.ts`).
- `src/lib/router/`: Router SPA berbasis History API.
- `src/lib/components/ui/`: Primitif generated `shadcn-svelte`.
- `src/lib/components/shared/`: Komponen reusable lintas fitur Amertask.
- `src/lib/components/layout/`: Shell navigasi (`AuthGate`, `HomeShell`, `ProjectShell`).
- `src/features/<fitur>/`: Fitur terisolasi dengan subfolder `components/`, `logic/` (`*.svelte.ts`), dan `utils/` (`*.ts`) sesuai kebutuhan.

## Perintah Utama

```bash
bun run dev
bun run check
bun run build
```
