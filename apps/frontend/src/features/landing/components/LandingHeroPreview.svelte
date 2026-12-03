<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import {
    PREVIEW_BOARD_COLUMNS,
    PREVIEW_PLANNING_ITEMS,
    PREVIEW_TABS,
    type PreviewTabId,
  } from "../utils/preview-data";

  let activePreview = $state<PreviewTabId>("planning");
</script>

<div class="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
  <div
    class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/40 px-4 py-3"
  >
    <div class="flex items-center gap-2">
      <span class="size-2.5 rounded-full bg-primary"></span>
      <span class="font-mono text-xs font-semibold text-foreground">
        ENG / Sistem Informasi
      </span>
    </div>
    <div class="flex items-center gap-1" role="tablist" aria-label="Pratinjau modul">
      {#each PREVIEW_TABS as tab (tab.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activePreview === tab.id}
          onclick={() => (activePreview = tab.id)}
          class={`min-h-9 rounded-md px-2.5 text-xs font-medium transition-colors ${
            activePreview === tab.id
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          {tab.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="p-4 sm:p-5">
    {#if activePreview === "planning"}
      <div class="space-y-2.5">
        {#each PREVIEW_PLANNING_ITEMS as item (item.code)}
          <div
            class="flex flex-col gap-1.5 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs text-muted-foreground">{item.code}</span>
                <Badge variant="outline" class="text-[11px]">{item.priority}</Badge>
              </div>
              <p class="mt-1 text-sm font-medium text-foreground">{item.title}</p>
            </div>
            <div class="flex items-center gap-2 sm:flex-col sm:items-end">
              <Badge variant="secondary" class="text-[11px]">{item.status}</Badge>
              <span class="text-xs text-muted-foreground">{item.dateRange}</span>
            </div>
          </div>
        {/each}
      </div>
    {:else if activePreview === "board"}
      <div class="grid gap-3 sm:grid-cols-3">
        {#each PREVIEW_BOARD_COLUMNS as col (col.name)}
          <div class="rounded-lg border border-border bg-background p-2.5 space-y-2">
            <p class="text-xs font-semibold text-muted-foreground">{col.name}</p>
            {#each col.items as task (task.code)}
              <div class="rounded-md border border-border bg-card p-2.5">
                <span class="font-mono text-[11px] text-muted-foreground">{task.code}</span>
                <p class="mt-0.5 text-xs font-medium leading-snug">{task.title}</p>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    {:else if activePreview === "graph"}
      <div class="space-y-3 rounded-lg border border-border bg-background p-4">
        <div class="flex items-center justify-between text-xs text-muted-foreground">
          <span>Lintasan Kritis (CPM)</span>
          <Badge variant="secondary">3 tugas terhubung</Badge>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div class="flex-1 rounded-lg border border-primary bg-card p-3">
            <p class="font-mono text-[11px] text-primary">ENG-12</p>
            <p class="text-xs font-semibold">Auth & Token</p>
          </div>
          <ArrowRight class="mx-auto size-4 shrink-0 rotate-90 text-primary sm:rotate-0" strokeWidth={1.75} />
          <div class="flex-1 rounded-lg border border-primary bg-card p-3">
            <p class="font-mono text-[11px] text-primary">ENG-13</p>
            <p class="text-xs font-semibold">Engine Jadwal</p>
          </div>
          <ArrowRight class="mx-auto size-4 shrink-0 rotate-90 text-primary sm:rotate-0" strokeWidth={1.75} />
          <div class="flex-1 rounded-lg border border-border bg-card p-3">
            <p class="font-mono text-[11px] text-muted-foreground">ENG-14</p>
            <p class="text-xs font-semibold">Ekspor Docs</p>
          </div>
        </div>
      </div>
    {:else}
      <div class="space-y-3 rounded-lg border border-border bg-background p-4">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold text-foreground">Dokumen SRS v1.0 (IEEE 830)</p>
          <Badge variant="secondary" class="text-[11px]">Siap Ekspor Docs</Badge>
        </div>
        <div class="space-y-2 text-xs text-muted-foreground">
          <div class="rounded-md border border-border bg-card p-2.5">
            <p class="font-semibold text-foreground">FR-01 Autentikasi Tim</p>
            <p class="mt-0.5">
              Sistem memverifikasi peran anggota sebelum membuka pengaturan proyek.
            </p>
          </div>
          <div class="rounded-md border border-border bg-card p-2.5">
            <p class="font-semibold text-foreground">NFR-01 Responsivitas Mobile</p>
            <p class="mt-0.5">
              Seluruh modul utama dapat dioperasikan pada lebar layar 375px tanpa scroll horizontal.
            </p>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
