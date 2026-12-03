<script lang="ts">
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";
  import type { RequirementDraftItem } from "../logic/requirements.svelte";

  interface Props {
    drafts: RequirementDraftItem[];
    selectedCount: number;
    onReset: () => void;
  }

  let { drafts = $bindable([]), selectedCount, onReset }: Props = $props();
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between text-xs text-muted-foreground">
    <span>{selectedCount} dari {drafts.length} draft dipilih untuk disimpan</span>
    <button type="button" class="font-medium text-primary hover:underline" onclick={onReset}>
      Ubah Konteks
    </button>
  </div>

  <div class="max-h-[45vh] space-y-2.5 overflow-y-auto pr-1">
    {#each drafts as item (item.key)}
      <div class="rounded-lg border border-border bg-secondary/25 p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label class="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input type="checkbox" class="size-4 accent-primary" bind:checked={item.selected} />
            <Badge variant={item.type === "FR" ? "default" : "secondary"}>{item.type}</Badge>
            <Badge variant="outline">{item.priority}</Badge>
            {#if item.nfrCategory}
              <span class="text-muted-foreground">{item.nfrCategory}</span>
            {/if}
          </label>
        </div>
        <Textarea rows={2} bind:value={item.description} />
        <Input placeholder="Kriteria penerimaan..." class="h-9 text-xs" bind:value={item.acceptanceCriteria} />
      </div>
    {/each}
  </div>
</div>
