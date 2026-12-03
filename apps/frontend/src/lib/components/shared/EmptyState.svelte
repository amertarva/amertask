<script lang="ts">
  import type { Component, Snippet } from "svelte";
  import { FolderOpen } from "@lucide/svelte";

  interface Props {
    title: string;
    description: string;
    icon?: Component<{ class?: string; strokeWidth?: number }>;
    action?: Snippet;
  }

  let { title, description, icon: Icon = FolderOpen, action }: Props = $props();
</script>

<div
  class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center"
>
  <div
    class="mb-4 flex size-12 items-center justify-center rounded-lg bg-secondary text-primary"
  >
    <Icon class="size-6" strokeWidth={1.75} />
  </div>
  <h3 class="text-base font-semibold text-foreground">{title}</h3>
  <p class="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
  {#if action}
    <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
      {@render action()}
    </div>
  {/if}
</div>
