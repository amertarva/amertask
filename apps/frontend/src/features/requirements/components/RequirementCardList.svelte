<script lang="ts">
  import { Pencil, Trash2 } from "@lucide/svelte";
  import type { Requirement } from "$lib/types";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    items: Requirement[];
    emptyText: string;
    onEdit: (item: Requirement) => void;
    onDelete: (item: Requirement) => void;
  }

  let { items, emptyText, onEdit, onDelete }: Props = $props();
</script>

{#if items.length === 0}
  <p class="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
    {emptyText}
  </p>
{:else}
  <div class="space-y-3">
    {#each items as item (item.id)}
      <article class="rounded-xl border border-border bg-card p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono text-xs font-bold text-primary">{item.code}</span>
            <Badge variant="outline" class="text-[11px]">{item.priority}</Badge>
            {#if item.nfrCategory}
              <Badge variant="secondary" class="text-[11px]">{item.nfrCategory}</Badge>
            {/if}
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              class="size-9 md:size-8"
              aria-label="Edit requirement"
              onclick={() => onEdit(item)}
            >
              <Pencil class="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              class="size-9 md:size-8 text-destructive"
              aria-label="Hapus requirement"
              onclick={() => onDelete(item)}
            >
              <Trash2 class="size-3.5" strokeWidth={1.75} />
            </Button>
          </div>
        </div>

        <p class="text-sm text-foreground leading-relaxed">{item.description}</p>

        {#if item.acceptanceCriteria}
          <p class="rounded-md bg-secondary/45 px-3 py-2 text-xs text-muted-foreground">
            <span class="font-semibold text-foreground">Kriteria:</span>
            {item.acceptanceCriteria}
          </p>
        {/if}
      </article>
    {/each}
  </div>
{/if}
