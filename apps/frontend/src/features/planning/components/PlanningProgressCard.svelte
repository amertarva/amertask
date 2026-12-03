<script lang="ts">
  import { ChevronDown, ChevronUp, Scale } from "@lucide/svelte";
  import type { StandalonePlanning } from "$lib/types";
  import type { ProgressResult } from "$lib/utils/progress";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    plannings: StandalonePlanning[];
    progress: ProgressResult;
  }

  let { plannings, progress }: Props = $props();
  let expanded = $state(false);

  const plannedCount = $derived(
    plannings.filter((p) => p.status === "planned").length,
  );
  const inExecutionCount = $derived(
    plannings.filter((p) => p.status === "in_execution").length,
  );
  const completedCount = $derived(
    plannings.filter((p) => p.status === "completed").length,
  );

  const activeTotal = $derived(
    Math.max(1, plannedCount + inExecutionCount + completedCount),
  );
  const completedPct = $derived((completedCount / activeTotal) * 100);
  const executionPct = $derived((inExecutionCount / activeTotal) * 100);

  const titleById = $derived(
    new Map(plannings.map((p) => [p.id, `PL-${p.number} ${p.title}`])),
  );

  const sortedBreakdown = $derived(
    [...progress.breakdown].sort((a, b) => b.contribution - a.contribution),
  );
</script>

<Card.Root class="mb-5">
  <Card.Content class="p-4 sm:p-5 space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <p class="text-sm font-semibold text-foreground">Progres Perencanaan</p>
          <Badge variant="outline" class="gap-1 text-[10px] font-medium">
            <Scale class="size-3" strokeWidth={1.75} />
            {progress.method === "weighted" ? "Berbobot Durasi" : "Berbasis Status"}
          </Badge>
        </div>
        <p class="text-xs text-muted-foreground">
          {progress.totalTasks} rencana aktif
          {#if progress.cancelledTasks > 0}
            · {progress.cancelledTasks} dibatalkan tidak dihitung
          {/if}
        </p>
      </div>

      <div class="flex items-baseline gap-1.5">
        <span class="font-mono text-2xl font-bold tracking-tight tabular-nums text-primary">
          {progress.percentage}%
        </span>
        <span class="text-xs text-muted-foreground">tercapai</span>
      </div>
    </div>

    <div
      class="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary"
      role="progressbar"
      aria-valuenow={progress.percentage}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Progres perencanaan"
    >
      {#if completedPct > 0}
        <div
          class="h-full bg-status-done transition-all duration-300"
          style={`width: ${completedPct}%;`}
        ></div>
      {/if}
      {#if executionPct > 0}
        <div
          class="h-full bg-accent transition-all duration-300"
          style={`width: ${executionPct}%;`}
        ></div>
      {/if}
    </div>

    <div class="grid grid-cols-3 gap-2.5">
      <div class="rounded-lg border border-border bg-secondary/35 px-3 py-2.5">
        <p class="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span class="size-2 rounded-full bg-muted-foreground/60"></span>
          Direncanakan
        </p>
        <p class="mt-1 text-lg font-bold tabular-nums text-foreground">{plannedCount}</p>
      </div>
      <div class="rounded-lg border border-border bg-secondary/35 px-3 py-2.5">
        <p class="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span class="size-2 rounded-full bg-accent"></span>
          Berjalan
        </p>
        <p class="mt-1 text-lg font-bold tabular-nums text-foreground">{inExecutionCount}</p>
      </div>
      <div class="rounded-lg border border-border bg-secondary/35 px-3 py-2.5">
        <p class="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <span class="size-2 rounded-full bg-status-done"></span>
          Selesai
        </p>
        <p class="mt-1 text-lg font-bold tabular-nums text-foreground">{completedCount}</p>
      </div>
    </div>

    {#if sortedBreakdown.length > 0}
      <div class="border-t border-border pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          class="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          {#if expanded}
            <ChevronUp class="size-3.5" strokeWidth={1.75} />
            Sembunyikan rincian kontribusi
          {:else}
            <ChevronDown class="size-3.5" strokeWidth={1.75} />
            Lihat rincian kontribusi ({sortedBreakdown.length} rencana)
          {/if}
        </Button>

        {#if expanded}
          <div class="mt-2.5 max-h-48 space-y-2 overflow-y-auto pr-1">
            {#each sortedBreakdown as item (item.taskId)}
              <div class="space-y-1 rounded-lg border border-border/70 bg-background/80 px-3 py-2">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="truncate font-medium text-foreground">
                    {titleById.get(item.taskId) ?? item.taskId}
                  </span>
                  <span class="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {item.durationDays}h × {item.weight}% =
                    <strong class="text-primary">{item.contribution.toFixed(1)}%</strong>
                  </span>
                </div>
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    class="h-full rounded-full bg-primary transition-all"
                    style={`width: ${Math.min(100, item.contribution)}%;`}
                  ></div>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </Card.Content>
</Card.Root>
