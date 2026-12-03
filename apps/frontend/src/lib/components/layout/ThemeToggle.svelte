<script lang="ts">
  import { Moon, Sun } from "@lucide/svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { themeState } from "$lib/state/theme.svelte";

  interface Props {
    compact?: boolean;
    class?: string;
  }

  let { compact = true, class: className = "" }: Props = $props();
</script>

<Button
  type="button"
  variant="ghost"
  size={compact ? "icon" : "default"}
  class={`min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 ${className}`}
  aria-label={themeState.isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
  title={themeState.isDark ? "Mode Terang (Amerta Paper)" : "Mode Gelap (Amerta Night)"}
  onclick={() => themeState.toggleColorMode()}
>
  {#if themeState.isDark}
    <Sun class="size-4" strokeWidth={1.75} />
    {#if !compact}
      <span>Mode Terang</span>
    {/if}
  {:else}
    <Moon class="size-4" strokeWidth={1.75} />
    {#if !compact}
      <span>Mode Gelap</span>
    {/if}
  {/if}
</Button>
