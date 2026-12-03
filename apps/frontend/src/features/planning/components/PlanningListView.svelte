<script lang="ts">
  import { Pencil, Rocket, Trash2 } from "@lucide/svelte";
  import type { StandalonePlanning } from "$lib/types";
  import * as Table from "$lib/components/ui/table/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { getPlanningStatusLabel } from "../logic/planning.svelte";

  interface Props {
    items: StandalonePlanning[];
    onPromote: (item: StandalonePlanning) => void;
    onEdit: (item: StandalonePlanning) => void;
    onDelete: (item: StandalonePlanning) => void;
  }

  let { items, onPromote, onEdit, onDelete }: Props = $props();
</script>

<div class="space-y-3 md:hidden">
  {#each items as item (item.id)}
    <article class="rounded-xl border border-border bg-card p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono text-xs text-muted-foreground">PL-{item.number}</span>
        <div class="flex items-center gap-1.5">
          <Badge variant="secondary" class="text-[11px]">{getPlanningStatusLabel(item.status)}</Badge>
          <Badge variant="outline" class="text-[11px] uppercase">{item.priority}</Badge>
        </div>
      </div>

      <h3 class="text-sm font-semibold text-foreground">{item.title}</h3>

      <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <span>{item.start_date?.slice(0, 10) ?? "-"} s.d. {item.due_date?.slice(0, 10) ?? "-"}</span>
        {#if item.estimated_hours}
          <span>{item.estimated_hours} jam</span>
        {/if}
        <span>{item.assignee?.name ?? "Belum ditugaskan"}</span>
      </div>

      {#if item.status === "planned"}
        <div class="flex items-center gap-2 pt-2 border-t border-border">
          <Button size="sm" class="min-h-11 flex-1" onclick={() => onPromote(item)}>
            <Rocket class="size-4" strokeWidth={1.75} />
            Promote
          </Button>
          <Button variant="outline" size="icon" class="min-h-11 min-w-11" aria-label="Edit rencana" onclick={() => onEdit(item)}>
            <Pencil class="size-4" strokeWidth={1.75} />
          </Button>
          <Button variant="outline" size="icon" class="min-h-11 min-w-11 text-destructive" aria-label="Hapus rencana" onclick={() => onDelete(item)}>
            <Trash2 class="size-4" strokeWidth={1.75} />
          </Button>
        </div>
      {/if}
    </article>
  {/each}
</div>

<div class="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
  <Table.Root>
    <Table.Header>
      <Table.Row>
        <Table.Head class="w-20">Kode</Table.Head>
        <Table.Head>Rencana Kerja</Table.Head>
        <Table.Head class="w-28">Status</Table.Head>
        <Table.Head class="w-44">Jadwal</Table.Head>
        <Table.Head class="w-20">Jam</Table.Head>
        <Table.Head class="w-36">Assignee</Table.Head>
        <Table.Head class="w-44 text-right">Aksi</Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each items as item (item.id)}
        <Table.Row>
          <Table.Cell class="font-mono text-xs text-muted-foreground">PL-{item.number}</Table.Cell>
          <Table.Cell>
            <p class="font-medium text-foreground">{item.title}</p>
            {#if item.plan_info}
              <p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{item.plan_info}</p>
            {/if}
          </Table.Cell>
          <Table.Cell>
            <Badge variant="secondary" class="text-xs">{getPlanningStatusLabel(item.status)}</Badge>
          </Table.Cell>
          <Table.Cell class="font-mono text-xs text-muted-foreground tabular-nums">
            {item.start_date?.slice(0, 10) ?? "-"} s.d. {item.due_date?.slice(0, 10) ?? "-"}
          </Table.Cell>
          <Table.Cell class="text-sm tabular-nums text-muted-foreground">
            {item.estimated_hours ?? "-"}
          </Table.Cell>
          <Table.Cell class="text-sm text-muted-foreground">
            {item.assignee?.name ?? "-"}
          </Table.Cell>
          <Table.Cell class="text-right">
            {#if item.status === "planned"}
              <div class="inline-flex items-center gap-1">
                <Button size="sm" variant="secondary" class="h-8 text-xs" onclick={() => onPromote(item)}>
                  <Rocket class="size-3.5" strokeWidth={1.75} />
                  Promote
                </Button>
                <Button variant="ghost" size="icon" class="size-8" aria-label="Edit rencana" onclick={() => onEdit(item)}>
                  <Pencil class="size-4" strokeWidth={1.75} />
                </Button>
                <Button variant="ghost" size="icon" class="size-8 text-destructive" aria-label="Hapus rencana" onclick={() => onDelete(item)}>
                  <Trash2 class="size-4" strokeWidth={1.75} />
                </Button>
              </div>
            {:else}
              <span class="text-xs text-muted-foreground">Terkunci</span>
            {/if}
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
