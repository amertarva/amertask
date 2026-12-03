<script lang="ts">
  import type { Snippet } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import * as Drawer from "$lib/components/ui/drawer/index.js";

  interface Props {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    title: string;
    description?: string;
    contentClass?: string;
    children?: Snippet;
    footer?: Snippet;
  }

  let {
    open = $bindable(false),
    onOpenChange,
    title,
    description,
    contentClass = "",
    children,
    footer,
  }: Props = $props();

  const isDesktop = new MediaQuery("(min-width: 768px)");

  function handleOpenChange(next: boolean) {
    open = next;
    onOpenChange?.(next);
  }
</script>

{#if isDesktop.current}
  <Dialog.Root {open} onOpenChange={handleOpenChange}>
    <Dialog.Content class={`max-h-[90vh] overflow-y-auto sm:max-w-lg ${contentClass}`}>
      <Dialog.Header>
        <Dialog.Title>{title}</Dialog.Title>
        {#if description}
          <Dialog.Description>{description}</Dialog.Description>
        {/if}
      </Dialog.Header>
      <div class="py-2">
        {@render children?.()}
      </div>
      {#if footer}
        <Dialog.Footer>
          {@render footer()}
        </Dialog.Footer>
      {/if}
    </Dialog.Content>
  </Dialog.Root>
{:else}
  <Drawer.Root {open} onOpenChange={handleOpenChange}>
    <Drawer.Content class={`max-h-[92vh] ${contentClass}`}>
      <Drawer.Header class="text-left">
        <Drawer.Title>{title}</Drawer.Title>
        {#if description}
          <Drawer.Description>{description}</Drawer.Description>
        {/if}
      </Drawer.Header>
      <div class="overflow-y-auto px-4 pb-4">
        {@render children?.()}
      </div>
      {#if footer}
        <Drawer.Footer class="border-t border-border pt-3">
          {@render footer()}
        </Drawer.Footer>
      {/if}
    </Drawer.Content>
  </Drawer.Root>
{/if}
