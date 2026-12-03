<script lang="ts">
  import { BookOpen } from "@lucide/svelte";
  import type { Requirement } from "$lib/types";
  import * as Card from "$lib/components/ui/card/index.js";

  interface Props {
    frList: Requirement[];
    nfrList: Requirement[];
  }

  let { frList, nfrList }: Props = $props();
</script>

<Card.Root>
  <Card.Header>
    <div class="flex items-center gap-2">
      <BookOpen class="size-4 text-primary" strokeWidth={1.75} />
      <Card.Title class="text-base">
        Lampiran Requirements ({frList.length} FR, {nfrList.length} NFR)
      </Card.Title>
    </div>
    <Card.Description>
      Bagian ini otomatis membaca data dari halaman Requirements dan ikut disertakan saat ekspor SRS ke Google Docs.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-4">
    {#if frList.length === 0 && nfrList.length === 0}
      <p class="text-sm text-muted-foreground">
        Belum ada FR/NFR yang terdaftar di proyek ini.
      </p>
    {:else}
      {#if frList.length > 0}
        <div class="space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Functional Requirements
          </p>
          <ul class="divide-y divide-border rounded-lg border border-border">
            {#each frList as item (item.id)}
              <li class="p-3 text-sm">
                <span class="font-mono text-xs font-bold text-primary mr-2">{item.code}</span>
                <span>{item.description}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}

      {#if nfrList.length > 0}
        <div class="space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Non-Functional Requirements
          </p>
          <ul class="divide-y divide-border rounded-lg border border-border">
            {#each nfrList as item (item.id)}
              <li class="p-3 text-sm">
                <span class="font-mono text-xs font-bold text-primary mr-2">{item.code}</span>
                <span>{item.description}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    {/if}
  </Card.Content>
</Card.Root>
