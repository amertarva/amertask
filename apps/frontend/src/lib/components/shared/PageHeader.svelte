<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    title: string;
    description?: string;
    eyebrow?: string;
    actions?: Snippet;
  }

  let { title, description, eyebrow, actions }: Props = $props();
</script>

<header class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
  <div class="min-w-0 space-y-1">
    {#if eyebrow}
      <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {eyebrow}
      </p>
    {/if}
    <h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
      {title}
    </h1>
    {#if description}
      <p class="text-sm text-muted-foreground max-w-2xl">
        {description}
      </p>
    {/if}
  </div>
  {#if actions}
    <div class="flex flex-wrap items-center gap-2 sm:shrink-0">
      {@render actions()}
    </div>
  {/if}
</header>
