# 05. Migrasi Fitur Kompleks: Graph, Gantt, Analytics, Requirements, dan SRS

Dokumen ini membahas migrasi 4 fitur paling kompleks di `apps/web` yang melibatkan library pihak ketiga (`@xyflow/react`, `chart.js`, `html-to-image`) serta file-file terbesar (366 sampai 672 baris).

---

## 1. `src/features/graph/` (`/projects/:teamSlug/graph`)

### Masalah Lama
Folder `components/dashboard/graph/` menumpuk **2.065 baris** hanya dalam 4 file:
- `TaskDependencyGraph.tsx` (672 baris): menggabungkan konstanta warna, algoritma auto-layout node, komponen custom node, panel aksi reschedule, dan konfigurasi `@xyflow/react` dalam satu file.
- `GanttView.tsx` (595 baris): menggabungkan filter, select-all/clear, pemanggilan `schedulingApi`, export PNG (`html-to-image`), dan state rescheduling.
- `CustomGanttChart.tsx` (399 baris) dan `GanttTooltip.tsx` (399 baris): banyak kalkulasi posisi piksel/tanggal di dalam komponen UI dan penuh banner komentar `// ───`.

### 1.1. Migrasi `TaskDependencyGraph` ke `@xyflow/svelte` (Context7)
Mengacu dokumentasi Context7 XYFlow (`/websites/deepwiki_xyflow_xyflow`):
- Ganti `ReactFlow`, `useNodesState`, `useEdgesState` dengan `<SvelteFlow bind:nodes bind:edges {nodeTypes} fitView />` dari `@xyflow/svelte` (jangan lupa import `@xyflow/svelte/dist/style.css`).
- **Wajib gunakan `$state.raw`** untuk array `nodes` dan `edges` agar Svelte 5 tidak membungkus setiap objek node dengan deep Proxy yang membebani performa saat drag/pan:

```svelte
<script lang="ts">
  import { SvelteFlow, Background, Controls, MiniMap, type Node, type Edge } from "@xyflow/svelte";
  import "@xyflow/svelte/dist/style.css";
  import TaskGraphNode from "./TaskGraphNode.svelte";

  const nodeTypes = { taskNode: TaskGraphNode };

  let nodes = $state.raw<Node[]>([]);
  let edges = $state.raw<Edge[]>([]);
</script>

<SvelteFlow bind:nodes bind:edges {nodeTypes} fitView onconnect={handleConnect} />
```

### Pemecahan File `src/features/graph/`
1. `GraphPage.svelte`: Switcher tab antara Dependency Graph dan Gantt Chart (dari `app/projects/[teamSlug]/graph/page.tsx`, 70 baris) + fetch data awal dari `schedulingApi.getGraph(teamSlug)`.
2. `graph-layout.ts`: Fungsi pure TypeScript untuk menyusun koordinat node & memetakan critical path edges (dipisah keluar dari 672 baris `TaskDependencyGraph.tsx`).
3. `TaskGraphNode.svelte`: Komponen custom node kartu task (menampilkan status, prioritas, critical path highlight, dan `<Handle>` source/target).
4. `TaskDependencyGraph.svelte`: Orkestrasi `<SvelteFlow>`, aksi tambah/hapus dependency (`POST`/`DELETE /dependencies`), dan trigger `POST /schedule`.
5. `gantt-geometry.ts`: Fungsi pure TypeScript untuk perhitungan rentang tanggal, lebar bar, progress bar, dan posisi koordinat tooltip (dikeluarkan dari `CustomGanttChart.tsx` dan `GanttTooltip.tsx`, mudah diuji dengan unit test).
6. `GanttView.svelte`, `CustomGanttChart.svelte`, `GanttTooltip.svelte`: Fokus pada rendering UI, interaksi hover/klik, dan export gambar memakai `html-to-image` (vanilla JS, langsung berjalan di Svelte 5).

Catatan: Jangan pernah memasang kembali `frappe-gantt`; library tersebut sudah tidak dipakai di `apps/web`.

---

## 2. `src/features/analytics/` (`/projects/:teamSlug/analytics`)

### Masalah Lama
- `AnalyticsDashboard.tsx` (405 baris) memakai `react-chartjs-2` hanya untuk 2 sampai 3 grafik Chart.js.

### Migrasi ke Vanilla `chart.js` + Svelte 5 `{@attach}` (Context7)
Mengacu dokumentasi resmi Context7 Svelte 5 (`/llmstxt/svelte_dev_svelte_llms_txt` bagian `@attach`), gunakan attachment pada elemen `<canvas>` agar lifecycle `Chart` tercipta sekali, reaktif terhadap perubahan data melalui nested `$effect`, dan otomatis di-`destroy()` saat unmount:

```svelte
<script lang="ts">
  import { Chart, type ChartConfiguration } from "chart.js/auto";
  import type { Attachment } from "svelte/attachments";

  interface Props {
    config: ChartConfiguration;
  }
  let { config }: Props = $props();

  const renderChart: Attachment<HTMLCanvasElement> = (canvas) => {
    const chart = new Chart(canvas, config);

    $effect(() => {
      chart.data = config.data;
      chart.update();
    });

    return () => chart.destroy();
  };
</script>

<canvas {@attach renderChart}></canvas>
```

### Pemecahan File `src/features/analytics/`
- `ChartCanvas.svelte`: Komponen wrapper tipis (~30 baris) di atas memakai `{@attach}`.
- `AnalyticsPage.svelte`: Filter rentang tanggal (`from`, `to`), kartu ringkasan KPI, dan 3 grafik (distribusi status, prioritas/assignee, tren penyelesaian) yang memanggil `analyticsApi.getTeamAnalytics`.

---

## 3. `src/features/requirements/` (`/projects/:teamSlug/requirements`)

### Sumber Lama
8 file di `components/dashboard/requirements/` (total 1.151 baris):
`RequirementsDashboard.tsx` (297), `AiGenerateModal.tsx` (198), `AiGenerateResultModal.tsx` (392), `FrList.tsx` (75), `NfrList.tsx` (80), `RequirementsHeader.tsx` (43), `RequirementsSummary.tsx` (47), `RequirementsSkeleton.tsx` (19).

### Target & Perbaikan (`src/features/requirements/`)
- Gunakan `requirementsApi` gabungan (sudah mencakup endpoint CRUD, `POST /requirements/ai-generate`, `GET /requirements/google-docs`, dan `POST /requirements/google-docs/copy`).
- Pecah `AiGenerateResultModal.svelte` (392 baris): pisahkan baris item draft FR/NFR yang dapat diedit agar modal tetap di bawah 250 baris.
- `RequirementsSkeleton.svelte` (19 baris) boleh dipertahankan atau langsung menggunakan `Skeleton.svelte` di dalam `RequirementsPage.svelte` jika tidak dipakai di tempat lain.

---

## 4. `src/features/srs/` (`/projects/:teamSlug/srs`)

### Sumber Lama
5 file di `components/dashboard/srs/` (total 1.035 baris):
`SrsDashboard.tsx` (366), `SrsSection.tsx` (369), `SrsRequirementsPreview.tsx` (202), `SrsMetadata.tsx` (62), `SrsHeader.tsx` (36).

### Target & Perbaikan (`src/features/srs/`)
- Gunakan `srsApi` gabungan (sudah mencakup `GET`/`PUT /srs`, `POST /srs/ai-generate-section`, `GET /srs/google-docs`, dan `POST /srs/google-docs/copy`).
- **Pecah `SrsSection.tsx` (369 baris)**:
  - Ekstrak editor field JSON (`glossary: Array<{ term, definition }>` dan `userCharacteristics: Array<{ role, description }>`) ke komponen terpisah `SrsJsonFieldEditor.svelte`.
  - Simpan definisi section groups sebagai konstanta bersih di `srs-sections.ts` tanpa banner komentar `// ───`.
- Pastikan tombol "Generate dengan AI" per section menampilkan loading indicator lokal per field (bukan memblokir seluruh halaman) dan menyimpan perubahan via `PUT /teams/:teamSlug/srs` (yang CORS-nya sudah diperbaiki di `refactoring/server/02-core-plugins-and-config.md`).
