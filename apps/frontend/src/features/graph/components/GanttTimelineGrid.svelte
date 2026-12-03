<script lang="ts">
  import type { GraphNode } from "$lib/types";
  import { formatIssueNumber, getInitials, STATUS_CONFIG } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as HoverCard from "$lib/components/ui/hover-card/index.js";
  import type { GanttTimeline } from "../utils/gantt-geometry";
  import {
    GANTT_STATUS_LEGEND,
    getGanttBarClasses,
    getStatusDotClass,
  } from "../utils/gantt-styles";
  import GanttHoverDetails from "./GanttHoverDetails.svelte";

  interface Props {
    teamSlug: string;
    timeline: GanttTimeline;
    showConnectors: boolean;
    scrollEl?: HTMLDivElement | null;
    onSelectTask: (task: GraphNode) => void;
  }

  let {
    teamSlug,
    timeline,
    showConnectors,
    scrollEl = $bindable(null),
    onSelectTask,
  }: Props = $props();
</script>

{#if timeline.bars.length === 0}
  <p class="p-10 text-center text-sm text-muted-foreground">
    Tidak ada tugas yang sesuai filter Gantt saat ini.
  </p>
{:else}
  <div bind:this={scrollEl} class="overflow-x-auto touch-pan-x">
    <div class="min-w-max">
      <div class="sticky top-0 z-20 flex border-b border-border bg-secondary/45">
        <div
          class="sticky left-0 z-30 flex w-44 shrink-0 flex-col justify-center border-r border-border bg-card/95 px-3.5 py-2 backdrop-blur-xs sm:w-64 lg:w-72"
        >
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Daftar Tugas
          </span>
          <span class="text-[11px] text-muted-foreground tabular-nums">
            {timeline.bars.length} item · {timeline.totalDays} hari
          </span>
        </div>

        <div class="relative" style={`width: ${timeline.totalWidthPx}px;`}>
          <div class="relative h-7 border-b border-border/70">
            {#each timeline.topGroups as grp (`${grp.leftPx}-${grp.label}`)}
              <div
                class="absolute top-0 bottom-0 flex items-center border-r border-border/70 px-2.5 text-[11px] font-semibold text-foreground"
                style={`left: ${grp.leftPx}px; width: ${grp.widthPx}px;`}
              >
                <span class="truncate">{grp.label}</span>
              </div>
            {/each}
          </div>

          <div class="relative h-9">
            {#each timeline.ticks as tick (tick.key)}
              <div
                class={`absolute top-0 bottom-0 flex flex-col items-center justify-center border-r border-border/45 px-1 text-center tabular-nums ${
                  tick.isToday
                    ? "bg-primary/12 text-primary font-bold"
                    : tick.isWeekend
                      ? "bg-muted/50 text-muted-foreground/80"
                      : "text-muted-foreground"
                }`}
                style={`left: ${tick.leftPx}px; width: ${tick.widthPx}px;`}
              >
                {#if tick.subLabel}
                  <span class="text-[9px] uppercase leading-none opacity-80">
                    {tick.subLabel}
                  </span>
                {/if}
                <span class="text-[11px] leading-tight truncate max-w-full">
                  {tick.label}
                </span>
              </div>
            {/each}

            {#if timeline.todayOffsetPx !== null}
              <div
                class="pointer-events-none absolute -bottom-1 z-20 -translate-x-1/2 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold leading-none text-primary-foreground shadow-xs"
                style={`left: ${timeline.todayOffsetPx}px;`}
              >
                Hari Ini
              </div>
            {/if}
          </div>
        </div>
      </div>

      <div class="relative flex">
        <div
          class="sticky left-0 z-20 w-44 shrink-0 divide-y divide-border border-r border-border bg-card/95 backdrop-blur-xs sm:w-64 lg:w-72"
        >
          {#each timeline.bars as bar (bar.task.id)}
            <button
              type="button"
              onclick={() => onSelectTask(bar.task)}
              style={`height: ${timeline.rowHeightPx}px;`}
              class={`group flex w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-secondary/50 ${
                bar.isCritical ? "border-l-2 border-l-accent" : "border-l-2 border-l-transparent"
              }`}
            >
              <span
                class={`size-2 shrink-0 rounded-full ${getStatusDotClass(bar.task.status)}`}
                title={STATUS_CONFIG[bar.task.status as keyof typeof STATUS_CONFIG]?.label ?? bar.task.status}
              ></span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[10px] font-medium text-muted-foreground shrink-0">
                    {formatIssueNumber(teamSlug, bar.task.number)}
                  </span>
                  <span class="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                    {bar.task.title}
                  </span>
                </div>
                <div class="mt-1 flex items-center gap-2">
                  {#if bar.task.assignee}
                    <Avatar.Root class="size-4 shrink-0">
                      {#if bar.task.assignee.avatar}
                        <Avatar.Image src={bar.task.assignee.avatar} alt={bar.task.assignee.name} />
                      {/if}
                      <Avatar.Fallback class="bg-primary/15 text-primary text-[9px] font-bold">
                        {bar.task.assignee.initials || getInitials(bar.task.assignee.name)}
                      </Avatar.Fallback>
                    </Avatar.Root>
                    <span class="truncate text-[11px] text-muted-foreground">
                      {bar.task.assignee.name}
                    </span>
                  {:else}
                    <span class="text-[11px] text-muted-foreground/75">Unassigned</span>
                  {/if}
                  <span class="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                    {bar.durationDays}h
                  </span>
                </div>
              </div>
            </button>
          {/each}
        </div>

        <div
          class="relative"
          style={`width: ${timeline.totalWidthPx}px; height: ${timeline.bars.length * timeline.rowHeightPx}px;`}
        >
          <div class="pointer-events-none absolute inset-0">
            {#each timeline.ticks as tick (tick.key)}
              <div
                class={`absolute top-0 bottom-0 border-r border-border/35 ${
                  tick.isToday
                    ? "bg-primary/5"
                    : tick.isWeekend
                      ? "bg-muted/35"
                      : ""
                }`}
                style={`left: ${tick.leftPx}px; width: ${tick.widthPx}px;`}
              ></div>
            {/each}
          </div>

          {#if timeline.todayOffsetPx !== null}
            <div
              class="pointer-events-none absolute top-0 bottom-0 z-10 w-[1.5px] bg-primary/70"
              style={`left: ${timeline.todayOffsetPx}px;`}
            ></div>
          {/if}

          {#if showConnectors && timeline.connectors.length > 0}
            <svg
              class="pointer-events-none absolute inset-0 z-10 overflow-visible"
              width={timeline.totalWidthPx}
              height={timeline.bars.length * timeline.rowHeightPx}
            >
              <defs>
                <marker id="gantt-arrow-normal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--muted-foreground)" opacity="0.65" />
                </marker>
                <marker id="gantt-arrow-critical" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
                </marker>
              </defs>
              {#each timeline.connectors as conn (conn.id)}
                <path
                  d={conn.path}
                  fill="none"
                  stroke={conn.isCritical ? "var(--accent)" : "var(--muted-foreground)"}
                  stroke-opacity={conn.isCritical ? "0.95" : "0.45"}
                  stroke-width={conn.isCritical ? "2" : "1.25"}
                  stroke-dasharray={conn.isCritical ? undefined : "4 3"}
                  marker-end={conn.isCritical ? "url(#gantt-arrow-critical)" : "url(#gantt-arrow-normal)"}
                />
              {/each}
            </svg>
          {/if}

          {#each timeline.bars as bar (bar.task.id)}
            <div
              class="relative flex items-center border-b border-border/45 last:border-b-0"
              style={`height: ${timeline.rowHeightPx}px;`}
            >
              <HoverCard.Root openDelay={160} closeDelay={80}>
                <HoverCard.Trigger>
                  {#snippet child({ props })}
                    <button
                      {...props}
                      type="button"
                      onclick={() => onSelectTask(bar.task)}
                      style={`left: ${bar.leftPx}px; width: ${bar.widthPx}px;`}
                      class={`group/bar absolute z-10 flex h-8 items-center overflow-hidden rounded-lg px-2.5 text-left shadow-2xs transition-all hover:z-20 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${getGanttBarClasses(bar)}`}
                    >
                      {#if bar.progress > 0 && bar.progress < 100}
                        <span
                          class="pointer-events-none absolute inset-y-0 left-0 bg-foreground/15"
                          style={`width: ${bar.progress}%;`}
                        ></span>
                      {/if}
                      <span class="relative z-10 flex w-full items-center justify-between gap-2 text-[11px] font-semibold">
                        <span class="truncate">{bar.task.title}</span>
                        {#if bar.widthPx >= 110}
                          <span class="shrink-0 font-mono text-[10px] opacity-85 tabular-nums">
                            {bar.progress}%
                          </span>
                        {/if}
                      </span>
                    </button>
                  {/snippet}
                </HoverCard.Trigger>
                <HoverCard.Content class="hidden w-72 p-3.5 md:block" side="top" align="start">
                  <GanttHoverDetails {teamSlug} {bar} />
                </HoverCard.Content>
              </HoverCard.Root>
            </div>
          {/each}
        </div>
      </div>
    </div>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary/25 px-4 py-2.5 text-[11px] text-muted-foreground">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {#each GANTT_STATUS_LEGEND as item (item.key)}
        <span class="inline-flex items-center gap-1.5">
          <span class={`size-2 rounded-full ${item.dot}`}></span>
          {item.label}
        </span>
      {/each}
      <span class="inline-flex items-center gap-1.5 font-medium text-foreground">
        <span class="h-2.5 w-4 rounded-xs bg-accent border border-warning/40"></span>
        Jalur Kritis
      </span>
    </div>
    <span class="text-[11px] text-muted-foreground">
      Ketuk bar tugas untuk penjadwalan ulang CPM
    </span>
  </div>
{/if}
