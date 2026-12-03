<script lang="ts">
  import { Plus, Trash2 } from "@lucide/svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";

  interface PairItem {
    first: string;
    second: string;
  }

  interface Props {
    items: PairItem[];
    firstPlaceholder: string;
    secondPlaceholder: string;
    addLabel: string;
    onUpdate: (next: PairItem[]) => void;
  }

  let {
    items,
    firstPlaceholder,
    secondPlaceholder,
    addLabel,
    onUpdate,
  }: Props = $props();

  function addRow() {
    onUpdate([...items, { first: "", second: "" }]);
  }

  function removeRow(index: number) {
    onUpdate(items.filter((_, idx) => idx !== index));
  }

  function updateCell(index: number, field: "first" | "second", value: string) {
    const next = items.map((row, idx) =>
      idx === index ? { ...row, [field]: value } : row,
    );
    onUpdate(next);
  }
</script>

<div class="space-y-2.5">
  {#if items.length === 0}
    <p class="text-xs text-muted-foreground">
      Belum ada entri. Klik tombol di bawah untuk menambahkan baris baru.
    </p>
  {:else}
    {#each items as row, idx (idx)}
      <div class="flex flex-col gap-2 rounded-lg border border-border bg-secondary/25 p-3 sm:flex-row sm:items-center">
        <Input
          placeholder={firstPlaceholder}
          class="h-11 sm:h-10 sm:w-1/3"
          value={row.first}
          oninput={(e) =>
            updateCell(idx, "first", (e.currentTarget as HTMLInputElement).value)}
        />
        <Input
          placeholder={secondPlaceholder}
          class="h-11 sm:h-10 sm:flex-1"
          value={row.second}
          oninput={(e) =>
            updateCell(idx, "second", (e.currentTarget as HTMLInputElement).value)}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="min-h-11 min-w-11 shrink-0 self-end text-destructive sm:min-h-9 sm:min-w-9 sm:self-auto"
          aria-label="Hapus baris"
          onclick={() => removeRow(idx)}
        >
          <Trash2 class="size-4" strokeWidth={1.75} />
        </Button>
      </div>
    {/each}
  {/if}

  <Button type="button" variant="outline" size="sm" class="min-h-10" onclick={addRow}>
    <Plus class="size-4" strokeWidth={1.75} />
    {addLabel}
  </Button>
</div>
