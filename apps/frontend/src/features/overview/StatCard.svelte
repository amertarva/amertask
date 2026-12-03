<script lang="ts">
  import type { Component } from "svelte";
  import * as Card from "$lib/components/ui/card/index.js";

  interface Props {
    label: string;
    value: number | string;
    hint?: string;
    icon: Component<{ class?: string; strokeWidth?: number }>;
  }

  let { label, value, hint, icon: Icon }: Props = $props();
</script>

<Card.Root>
  <Card.Content class="p-4">
    <div class="flex items-center justify-between gap-2">
      <p class="text-xs font-medium text-muted-foreground">{label}</p>
      <div class="flex size-8 items-center justify-center rounded-md bg-secondary text-primary">
        <Icon class="size-4" strokeWidth={1.75} />
      </div>
    </div>
    <p class="mt-2 text-2xl font-bold tracking-tight tabular-nums text-foreground">
      {value}
    </p>
    {#if hint}
      <p class="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    {/if}
  </Card.Content>
</Card.Root>
