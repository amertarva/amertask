<script lang="ts">
  import { Crosshair, Download, GitBranch, Loader2 } from "@lucide/svelte";
  import * as ToggleGroup from "$lib/components/ui/toggle-group/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import type { GanttScale } from "../utils/gantt-geometry";

  interface Props {
    summary: { total: number; critical: number; done: number; avgProgress: number };
    scale: GanttScale;
    statusFilter: string;
    criticalOnly: boolean;
    showConnectors: boolean;
    hasToday: boolean;
    exportingPng: boolean;
    canExport: boolean;
    onScaleChange: (scale: GanttScale) => void;
    onScrollToday: () => void;
    onExportPng: () => void;
  }

  let {
    summary,
    scale,
    statusFilter = $bindable("all"),
    criticalOnly = $bindable(false),
    showConnectors = $bindable(true),
    hasToday,
    exportingPng,
    canExport,
    onScaleChange,
    onScrollToday,
    onExportPng,
  }: Props = $props();

  function handleScale(next: string) {
    if (next === "day" || next === "week" || next === "month") {
      onScaleChange(next);
    }
  }
</script>

<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
  <div class="rounded-xl border border-border bg-card px-3.5 py-2.5">
    <p class="text-[11px] font-medium text-muted-foreground">Tugas Terjadwal</p>
    <p class="mt-0.5 text-lg font-bold tabular-nums text-foreground">{summary.total}</p>
  </div>
  <div class="rounded-xl border border-border bg-card px-3.5 py-2.5">
    <p class="text-[11px] font-medium text-muted-foreground">Jalur Kritis</p>
    <p class="mt-0.5 text-lg font-bold tabular-nums text-warning">{summary.critical}</p>
  </div>
  <div class="rounded-xl border border-border bg-card px-3.5 py-2.5">
    <p class="text-[11px] font-medium text-muted-foreground">Rata-Rata Progres</p>
    <p class="mt-0.5 text-lg font-bold tabular-nums text-primary">{summary.avgProgress}%</p>
  </div>
  <div class="rounded-xl border border-border bg-card px-3.5 py-2.5">
    <p class="text-[11px] font-medium text-muted-foreground">Selesai</p>
    <p class="mt-0.5 text-lg font-bold tabular-nums text-success">
      {summary.done} / {summary.total}
    </p>
  </div>
</div>

<div class="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-card/70 p-2.5">
  <div class="flex flex-wrap items-center gap-2">
    <ToggleGroup.Root
      type="single"
      variant="outline"
      size="sm"
      value={scale}
      onValueChange={handleScale}
      aria-label="Skala waktu Gantt"
    >
      <ToggleGroup.Item value="day" class="min-h-9 px-3 text-xs">Hari</ToggleGroup.Item>
      <ToggleGroup.Item value="week" class="min-h-9 px-3 text-xs">Minggu</ToggleGroup.Item>
      <ToggleGroup.Item value="month" class="min-h-9 px-3 text-xs">Bulan</ToggleGroup.Item>
    </ToggleGroup.Root>

    <select
      aria-label="Filter status Gantt"
      bind:value={statusFilter}
      class="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <option value="all">Semua Status</option>
      <option value="todo">Perlu Dikerjakan</option>
      <option value="in_progress">Sedang Dikerjakan</option>
      <option value="in_review">Dalam Ulasan</option>
      <option value="bug">Terkendala</option>
      <option value="done">Selesai</option>
    </select>

    <button
      type="button"
      aria-pressed={criticalOnly}
      onclick={() => (criticalOnly = !criticalOnly)}
      class={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
        criticalOnly
          ? "border-accent bg-accent text-accent-foreground"
          : "border-border bg-background text-muted-foreground hover:text-foreground"
      }`}
    >
      <span class="size-2 rounded-full bg-current"></span>
      Jalur Kritis
    </button>

    <button
      type="button"
      aria-pressed={showConnectors}
      onclick={() => (showConnectors = !showConnectors)}
      class={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
        showConnectors
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border bg-background text-muted-foreground hover:text-foreground"
      }`}
    >
      <GitBranch class="size-3.5" strokeWidth={1.75} />
      Dependensi
    </button>
  </div>

  <div class="flex items-center gap-2">
    {#if hasToday}
      <Button variant="ghost" size="sm" class="min-h-9 text-xs" onclick={onScrollToday}>
        <Crosshair class="size-3.5" strokeWidth={1.75} />
        Hari Ini
      </Button>
    {/if}
    <Button
      variant="outline"
      size="sm"
      class="min-h-9 text-xs"
      disabled={exportingPng || !canExport}
      onclick={onExportPng}
    >
      {#if exportingPng}
        <Loader2 class="size-3.5 animate-spin" strokeWidth={1.75} />
        Mengekspor...
      {:else}
        <Download class="size-3.5" strokeWidth={1.75} />
        Export PNG
      {/if}
    </Button>
  </div>
</div>
