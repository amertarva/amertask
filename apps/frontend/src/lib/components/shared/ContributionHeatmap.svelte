<script lang="ts">
  import {
    Activity,
    CalendarDays,
    CheckCircle2,
    Flame,
    TrendingUp,
  } from "@lucide/svelte";
  import type { UserActivity } from "$lib/types";
  import {
    buildHeatmapGrid,
    getWeekCountForRange,
    type HeatmapCell,
    type HeatmapRange,
  } from "$lib/utils/heatmap";
  import * as Card from "$lib/components/ui/card/index.js";
  import * as ToggleGroup from "$lib/components/ui/toggle-group/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";

  interface Props {
    activity: UserActivity | null;
    loading?: boolean;
    compact?: boolean;
    title?: string;
  }

  let {
    activity,
    loading = false,
    compact = false,
    title = "Aktivitas & Kontribusi",
  }: Props = $props();

  let range = $state<HeatmapRange>("12m");
  let activeCell = $state<HeatmapCell | null>(null);

  const weekCount = $derived(compact ? 16 : getWeekCountForRange(range));
  const grid = $derived(buildHeatmapGrid(activity?.activities ?? [], weekCount));

  const stats = $derived(
    activity?.stats ?? {
      totalLast30Days: 0,
      currentStreak: 0,
      dailyAverage: 0,
    },
  );

  // Map 5 intensity levels directly to CSS variables defined in app.css
  const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: "bg-heatmap-0 ring-1 ring-inset ring-heatmap-border-0",
    1: "bg-heatmap-1 ring-1 ring-inset ring-heatmap-border-1",
    2: "bg-heatmap-2 ring-1 ring-inset ring-heatmap-border-2",
    3: "bg-heatmap-3 ring-1 ring-inset ring-heatmap-border-3",
    4: "bg-heatmap-4 ring-1 ring-inset ring-heatmap-border-4",
  };

  const DAY_LABELS = ["", "Sen", "", "Rab", "", "Jum", ""] as const;

  function handleRangeChange(next: string) {
    if (next === "12m" || next === "6m" || next === "3m") {
      range = next;
    }
  }
</script>

<Card.Root class="overflow-hidden">
  <Card.Header class="pb-3">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0 space-y-1">
        <div class="flex items-center gap-2">
          <div class="flex size-7 items-center justify-center rounded-md bg-primary/12 text-primary">
            <Activity class="size-4" strokeWidth={1.75} />
          </div>
          <Card.Title class="text-base">{title}</Card.Title>
        </div>
        <Card.Description class="text-xs">
          {#if activeCell}
            <span class="font-medium text-foreground">{activeCell.dateLabel}</span>
            <span> · </span>
            <span class="font-mono font-semibold text-primary tabular-nums">
              {activeCell.count} aktivitas
            </span>
          {:else}
            <span class="tabular-nums">
              {grid.totalInRange} kontribusi pada {grid.activeDaysInRange} hari aktif
            </span>
          {/if}
        </Card.Description>
      </div>

      {#if !compact}
        <ToggleGroup.Root
          type="single"
          variant="outline"
          size="sm"
          value={range}
          onValueChange={handleRangeChange}
          aria-label="Rentang grafik kontribusi"
          class="self-start sm:self-auto"
        >
          <ToggleGroup.Item value="3m" class="min-h-9 px-2.5 text-xs">3 Bln</ToggleGroup.Item>
          <ToggleGroup.Item value="6m" class="min-h-9 px-2.5 text-xs">6 Bln</ToggleGroup.Item>
          <ToggleGroup.Item value="12m" class="min-h-9 px-2.5 text-xs">12 Bln</ToggleGroup.Item>
        </ToggleGroup.Root>
      {:else}
        <Badge variant="secondary" class="w-fit text-[11px] tabular-nums">
          Streak {stats.currentStreak} hari
        </Badge>
      {/if}
    </div>
  </Card.Header>

  <Card.Content class="space-y-4">
    {#if loading}
      <div class="space-y-3" aria-busy="true">
        <Skeleton class="h-28 w-full rounded-lg" />
        {#if !compact}
          <div class="grid grid-cols-3 gap-3">
            <Skeleton class="h-16 rounded-lg" />
            <Skeleton class="h-16 rounded-lg" />
            <Skeleton class="h-16 rounded-lg" />
          </div>
        {/if}
      </div>
    {:else}
      <div class="overflow-x-auto pb-2 touch-pan-x">
        <div class="inline-flex flex-col gap-1.5 min-w-max">
          <div
            class="relative h-4 ml-8 text-[10px] font-medium text-muted-foreground"
            style={`width: ${grid.weeks.length * 15}px;`}
          >
            {#each grid.monthLabels as item (`${item.weekIndex}-${item.label}`)}
              <span
                class="absolute top-0 leading-none"
                style={`left: ${item.weekIndex * 15}px;`}
              >
                {item.label}
              </span>
            {/each}
          </div>

          <div class="flex items-start gap-2">
            <div class="grid grid-rows-7 gap-[3px] w-6 shrink-0 text-[10px] font-medium text-muted-foreground">
              {#each DAY_LABELS as day, i (i)}
                <span class="flex h-3 items-center justify-end leading-none">
                  {day}
                </span>
              {/each}
            </div>

            <div class="flex gap-[3px]" role="grid" aria-label="Peta kontribusi harian">
              {#each grid.weeks as week, wIdx (wIdx)}
                <div class="grid grid-rows-7 gap-[3px]" role="row">
                  {#each week as cell (cell.dateStr)}
                    {#if cell.isFuture}
                      <span class="size-3 rounded-[3px] opacity-0"></span>
                    {:else}
                      <Tooltip.Root>
                        <Tooltip.Trigger>
                          {#snippet child({ props })}
                            <button
                              {...props}
                              type="button"
                              aria-label={`${cell.dateLabel}: ${cell.count} aktivitas`}
                              onmouseenter={() => (activeCell = cell)}
                              onfocus={() => (activeCell = cell)}
                              onclick={() => (activeCell = cell)}
                              class={`size-3 rounded-[3px] transition-transform duration-150 hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${LEVEL_CLASSES[cell.level]} ${
                                cell.isToday ? "ring-1 ring-offset-1 ring-primary" : ""
                              }`}
                            ></button>
                          {/snippet}
                        </Tooltip.Trigger>
                        <Tooltip.Content side="top" class="px-2.5 py-1.5 text-xs">
                          <p class="font-semibold tabular-nums">
                            {cell.count === 0 ? "Tidak ada aktivitas" : `${cell.count} aktivitas`}
                          </p>
                          <p class="text-[11px] opacity-80">{cell.dateLabel}</p>
                        </Tooltip.Content>
                      </Tooltip.Root>
                    {/if}
                  {/each}
                </div>
              {/each}
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span class="inline-flex items-center gap-1.5">
          <CalendarDays class="size-3.5" strokeWidth={1.75} />
          Ketuk atau arahkan kursor pada kotak untuk melihat detail hari
        </span>
        <div class="flex items-center gap-1.5">
          <span>Sedikit</span>
          <div class="flex items-center gap-[3px]">
            {#each [0, 1, 2, 3, 4] as lvl (lvl)}
              <span
                class={`size-3 rounded-[3px] ${LEVEL_CLASSES[lvl as 0 | 1 | 2 | 3 | 4]}`}
              ></span>
            {/each}
          </div>
          <span>Banyak</span>
        </div>
      </div>

      {#if !compact}
        <div class="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
          <div class="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-3.5">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success/12 text-success">
              <CheckCircle2 class="size-5" strokeWidth={1.75} />
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                30 Hari Terakhir
              </p>
              <p class="text-xl font-bold tabular-nums text-foreground">
                {stats.totalLast30Days}
                <span class="text-xs font-normal text-muted-foreground">aksi</span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-3.5">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
              <Flame class="size-5" strokeWidth={1.75} />
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Streak Aktif
              </p>
              <p class="text-xl font-bold tabular-nums text-foreground">
                {stats.currentStreak}
                <span class="text-xs font-normal text-muted-foreground">hari</span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-3.5">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <TrendingUp class="size-5" strokeWidth={1.75} />
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Rata-Rata Harian
              </p>
              <p class="text-xl font-bold tabular-nums text-foreground">
                {stats.dailyAverage}
                <span class="text-xs font-normal text-muted-foreground">aksi/hari</span>
              </p>
            </div>
          </div>
        </div>
      {/if}
    {/if}
  </Card.Content>
</Card.Root>
